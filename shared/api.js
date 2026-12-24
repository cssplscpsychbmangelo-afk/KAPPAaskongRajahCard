import {
  CardValidationError,
  formatCardDate,
  getChristmasInfo,
  getUnlockAt,
  hashOwnerToken,
  isCardUnlocked,
  makeCardId,
  makeOwnerToken,
  normalizeRecipientKey,
  publicCard,
  validateCardInput,
  validateCardPatch,
} from './card-utils.js';

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function methodNotAllowed() {
  return json({ error: 'That method is not supported for this endpoint.' }, 405);
}

async function readJson(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 32000) {
    const error = new CardValidationError('This card is a little too large to send.', 'card');
    error.status = 413;
    throw error;
  }
  let text;
  try {
    text = await request.text();
  } catch {
    throw new CardValidationError('We could not read that card. Please try again.', 'card');
  }
  if (!text || text.length > 32000) {
    throw new CardValidationError('Please complete the card and try again.', 'card');
  }
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch {
    throw new CardValidationError('Please send a valid card request.', 'card');
  }
}

function requestOwnerToken(request, body) {
  const header = request.headers.get('x-owner-token') || request.headers.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return header || body?.ownerToken || '';
}

async function isOwner(card, token) {
  if (!token || !card?.ownerTokenHash) return false;
  const hash = await hashOwnerToken(token);
  return Boolean(hash && hash === card.ownerTokenHash);
}

function validId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
}

function cardNotFound() {
  return json({ error: 'We could not find that Christmas card.', code: 'CARD_NOT_FOUND' }, 404);
}

function sealedCard(card, now) {
  return json(
    {
      error: 'This little surprise is still sealed.',
      code: 'CARD_SEALED',
      card: publicCard(card, now),
    },
    423,
  );
}

async function handleCards(request, store, url) {
  if (url.pathname === '/api/cards' || url.pathname === '/api/cards/') {
    if (request.method === 'GET') {
      const recipient = url.searchParams.get('recipient') || url.searchParams.get('name') || '';
      if (!recipient.trim() || recipient.length > 80) {
        return json({ error: 'Enter a name between 1 and 80 characters.' }, 400);
      }
      const recipientKey = normalizeRecipientKey(recipient);
      if (!recipientKey) return json({ error: 'Enter a name to find your surprise.' }, 400);
      const cards = await store.listByRecipient(recipientKey);
      const now = new Date();
      return json({
        recipient: recipient.trim(),
        count: cards.length,
        cards: cards.map((card) => publicCard(card, now)),
        christmas: getChristmasInfo(now),
      });
    }
    if (request.method === 'POST') {
      const input = await readJson(request);
      const validated = validateCardInput(input);
      const createdAt = new Date();
      const ownerToken = makeOwnerToken();
      const ownerTokenHash = await hashOwnerToken(ownerToken);
      const card = {
        id: makeCardId(),
        ...validated,
        ownerTokenHash,
        createdAt,
        unlockAt: getUnlockAt(createdAt),
      };
      const saved = await store.createCard(card);
      return json(
        {
          card: publicCard(saved, createdAt),
          ownerToken,
          sharePath: `/?card=${encodeURIComponent(saved.id)}#surprise`,
          storage: store.kind,
        },
        201,
      );
    }
    return methodNotAllowed();
  }

  const match = url.pathname.match(/^\/api\/cards\/([^/]+)\/?$/);
  if (!match) return null;
  const id = decodeURIComponent(match[1]);
  if (!validId(id)) return cardNotFound();
  const card = await store.getCard(id);
  if (!card) return cardNotFound();
  const now = new Date();

  if (request.method === 'GET') {
    const token = requestOwnerToken(request);
    const owner = await isOwner(card, token);
    const unlocked = isCardUnlocked(card, now);
    if (!unlocked && !owner) return sealedCard(card, now);
    return json({
      card: publicCard(card, now, { includeMessage: true }),
      ownerPreview: owner && !unlocked,
    });
  }

  if (request.method === 'PATCH') {
    const input = await readJson(request);
    const token = requestOwnerToken(request, input);
    if (!(await isOwner(card, token))) {
      return json({ error: 'Only the card creator can edit this card.' }, 403);
    }
    const validated = validateCardPatch(input, card);
    const updated = await store.updateCard(id, { ...card, ...validated, id });
    if (!updated) return cardNotFound();
    return json({ card: publicCard(updated, now, { includeMessage: true }) });
  }

  if (request.method === 'DELETE') {
    const input = request.method === 'DELETE' && request.headers.get('content-length') !== '0'
      ? await readJson(request).catch(() => ({}))
      : {};
    const token = requestOwnerToken(request, input);
    if (!(await isOwner(card, token))) {
      return json({ error: 'Only the card creator can delete this card.' }, 403);
    }
    const deleted = await store.deleteCard(id);
    return deleted ? json({ ok: true }) : cardNotFound();
  }

  return methodNotAllowed();
}

/**
 * A small, framework-neutral API handler. The local Node server and Cloudflare
 * Pages Function both use this same validation, privacy, and unlocking logic.
 */
export async function handleApiRequest(request, store) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        'access-control-allow-headers': 'Content-Type, X-Owner-Token, Authorization',
      },
    });
  }

  try {
    if (url.pathname === '/api/health' || url.pathname === '/api/health/') {
      if (method !== 'GET') return methodNotAllowed();
      return json({
        ok: true,
        storage: store.kind,
        database: store.kind === 'neon' ? 'neon' : 'local-development',
        christmas: getChristmasInfo(),
      });
    }

    if (url.pathname === '/api/stats' || url.pathname === '/api/stats/') {
      if (method !== 'GET') return methodNotAllowed();
      return json(await store.getStats());
    }

    if (url.pathname === '/api/visitors' || url.pathname === '/api/visitors/') {
      if (method !== 'POST') return methodNotAllowed();
      const input = await readJson(request);
      const visitorId = typeof input.visitorId === 'string' ? input.visitorId.trim() : '';
      if (!/^[a-zA-Z0-9_-]{8,128}$/.test(visitorId)) {
        return json({ error: 'A valid visitor ID is required.' }, 400);
      }
      await store.recordVisitor(visitorId);
      return json(await store.getStats(), 201);
    }

    const cardResponse = await handleCards(request, store, url);
    if (cardResponse) return cardResponse;
    return json({ error: 'API route not found.' }, 404);
  } catch (error) {
    if (error instanceof CardValidationError) {
      return json({ error: error.message, field: error.field }, error.status || 400);
    }
    console.error('Dear Christmas API error:', error);
    return json(
      { error: 'The card desk is having a little trouble. Please try again in a moment.' },
      500,
    );
  }
}

// Kept exported for lightweight API documentation and tests.
export { formatCardDate };
