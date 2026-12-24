import { handleApiRequest } from '../../shared/api.js';
import { createNeonStore } from '../../shared/neon-store.js';

let store;

async function handle(context) {
  const connectionString = context.env.DATABASE_URL || context.env.NEON_DATABASE_URL;
  if (!connectionString) {
    return Response.json(
      {
        error: 'Neon is not connected yet. Add DATABASE_URL to this Cloudflare Pages project.',
        code: 'NEON_NOT_CONFIGURED',
      },
      { status: 503, headers: { 'cache-control': 'no-store' } },
    );
  }

  try {
    // Reuse the driver within a warm isolate; schema creation is idempotent.
    store ||= createNeonStore(connectionString);
    await store.ensureSchema();
    return await handleApiRequest(context.request, store);
  } catch (error) {
    console.error('Cloudflare API error:', error);
    return Response.json(
      { error: 'The card desk is having a little trouble. Please try again.' },
      { status: 500, headers: { 'cache-control': 'no-store' } },
    );
  }
}

export {
  handle as onRequest,
  handle as onRequestGet,
  handle as onRequestPost,
  handle as onRequestPatch,
  handle as onRequestDelete,
  handle as onRequestOptions,
};
