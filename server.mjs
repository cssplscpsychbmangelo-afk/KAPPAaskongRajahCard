import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { handleApiRequest } from './shared/api.js';
import { createNeonStore } from './shared/neon-store.js';
import { createLocalStore } from './server/local-store.js';

const root = process.cwd();

// Load a local .env without adding a runtime dependency. Existing environment
// variables always win, and Cloudflare supplies its own env object separately.
const localEnvFile = resolve(root, '.env');
if (existsSync(localEnvFile)) {
  for (const line of readFileSync(localEnvFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

const isProduction = process.env.NODE_ENV === 'production';
const connectionString = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
const store = connectionString ? createNeonStore(connectionString) : createLocalStore();
await store.ensureSchema();

const app = express();
app.disable('x-powered-by');

// Keep the API body small: cards are plain text, not file uploads.
app.use('/api', express.raw({ type: () => true, limit: '32kb' }));
app.use('/api', async (req, res) => {
  try {
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }
    const method = req.method.toUpperCase();
    const request = new Request(`http://${req.headers.host || 'localhost'}${req.originalUrl}`, {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : req.body,
    });
    const response = await handleApiRequest(request, store);
    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.send(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('Local API adapter error:', error);
    res.status(500).json({ error: 'The card desk is having a little trouble. Please try again.' });
  }
});

let vite;
if (isProduction) {
  const dist = resolve(root, 'dist');
  if (!existsSync(dist)) throw new Error('Missing dist folder. Run npm run build first.');
  app.use(express.static(dist, { maxAge: '1h', etag: true }));
  app.use((req, res, next) => {
    if (req.method === 'GET' && acceptsHtml(req)) {
      return res.sendFile(resolve(dist, 'index.html'));
    }
    next();
  });
} else {
  const { createServer } = await import('vite');
  vite = await createServer({
    root,
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

function acceptsHtml(req) {
  return req.headers.accept?.includes('text/html') || req.headers.accept === '*/*';
}

const portArgument = process.argv.find((argument) => argument.startsWith('--port='));
const port = Number(process.env.PORT || portArgument?.split('=')[1] || 5173);
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Dear Christmas is open at http://0.0.0.0:${port}`);
  console.log(`Storage: ${store.kind === 'neon' ? 'Neon' : 'local persistent development store'}`);
});

async function shutdown() {
  server.close();
  if (vite) await vite.close();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
