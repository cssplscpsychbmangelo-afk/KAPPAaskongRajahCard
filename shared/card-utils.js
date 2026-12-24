export const PHT_OFFSET_MS = 8 * 60 * 60 * 1000;
export const MAX_MESSAGE_LENGTH = 1200;

export const TEMPLATES = ['classic', 'midnight', 'berry'];
export const COLORS = ['ivory', 'blush', 'sage', 'midnight'];
export const DECORATIONS = ['tree', 'star', 'snowflake', 'gift'];
export const FONTS = ['serif', 'sans', 'handwritten'];

export class CardValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'CardValidationError';
    this.field = field;
  }
}

function cleanText(value, field, { required = false, max = 80, multiline = false } = {}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') {
    throw new CardValidationError(`${field} must be text.`, field);
  }

  // Cards are rendered as plain text by React. Removing markup characters and
  // control characters keeps stored data tidy without changing normal messages.
  const withoutControls = value
    .normalize('NFKC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  const cleaned = (multiline ? withoutControls.replace(/<[^>]*>/g, '') : withoutControls)
    .replace(/[<>]/g, '')
    .trim();

  if (required && !cleaned) {
    throw new CardValidationError(`${field} is required.`, field);
  }
  if (cleaned.length > max) {
    throw new CardValidationError(`${field} must be ${max} characters or fewer.`, field);
  }
  if (!multiline) return cleaned.replace(/\s+/g, ' ');
  return cleaned.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
}

function cleanChoice(value, allowed, field, fallback) {
  const choice = value === undefined || value === null || value === '' ? fallback : value;
  if (typeof choice !== 'string' || !allowed.includes(choice)) {
    throw new CardValidationError(`Please choose a valid ${field}.`, field);
  }
  return choice;
}

export function normalizeRecipientKey(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLocaleLowerCase('en-PH')
    .replace(/\s+/g, ' ')
    .trim();
}

const SPOTIFY_TRACK_ID = /^[A-Za-z0-9]{22}$/;

export function parseSpotifyTrack(value) {
  if (typeof value !== 'string') return null;
  let input = value.normalize('NFKC').trim();
  if (!input || input.length > 1000) return null;

  if (/^spotify:track:/i.test(input)) {
    input = `https://open.spotify.com/track/${input.replace(/^spotify:track:/i, '')}`;
  } else if (!/^https?:\/\//i.test(input)) {
    input = `https://${input}`;
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (!['open.spotify.com', 'spotify.com', 'www.spotify.com'].includes(parsed.hostname.toLowerCase())) return null;

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments[0]?.startsWith('intl-')) segments.shift();
  if (segments.length !== 2 || segments[0] !== 'track' || !SPOTIFY_TRACK_ID.test(segments[1])) return null;

  const id = segments[1];
  const url = `https://open.spotify.com/track/${id}`;
  return {
    id,
    url,
    embedUrl: `https://open.spotify.com/embed/track/${id}?utm_source=generator&theme=0`,
  };
}

function cleanSpotifyUrl(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new CardValidationError('Spotify link must be text.', 'spotifyUrl');
  }
  if (!value.trim()) return null;
  if (value.length > 1000) {
    throw new CardValidationError('Spotify link is too long.', 'spotifyUrl');
  }
  const parsed = parseSpotifyTrack(value);
  if (!parsed) {
    throw new CardValidationError('Paste a valid Spotify track link, or leave this field empty.', 'spotifyUrl');
  }
  return parsed.url;
}

export function validateCardInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new CardValidationError('Please send a valid card.', 'card');
  }

  const recipient = cleanText(input.recipient, 'Recipient name', { required: true, max: 80 });
  const sender = cleanText(input.sender, 'Sender name', { max: 80 });
  const message = cleanText(input.message, 'Christmas message', {
    required: true,
    max: MAX_MESSAGE_LENGTH,
    multiline: true,
  });

  return {
    recipient,
    recipientKey: normalizeRecipientKey(recipient),
    sender: sender || null,
    message,
    spotifyUrl: cleanSpotifyUrl(input.spotifyUrl),
    template: cleanChoice(input.template, TEMPLATES, 'template', 'classic'),
    color: cleanChoice(input.color, COLORS, 'color', 'ivory'),
    decoration: cleanChoice(input.decoration, DECORATIONS, 'decoration', 'tree'),
    font: cleanChoice(input.font, FONTS, 'font', 'serif'),
  };
}

export function validateCardPatch(input, existing) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new CardValidationError('Please send a valid update.', 'card');
  }
  return validateCardInput({ ...existing, ...input });
}

export function philippineParts(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('Invalid date');
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => Number(parts.find((part) => part.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

// Midnight on December 25 in Asia/Manila is 16:00 UTC on December 24.
export function christmasTarget(year) {
  return new Date(Date.UTC(Number(year), 11, 24, 16, 0, 0, 0));
}

export function getUnlockAt(createdAt = new Date()) {
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const { year, month, day } = philippineParts(created);
  // A card made after Christmas Day is a surprise for next year. A card made
  // on Christmas Day itself opens immediately, just like the existing cards.
  const targetYear = month === 12 && day > 25 ? year + 1 : year;
  return christmasTarget(targetYear);
}

export function getChristmasInfo(value = new Date()) {
  const now = value instanceof Date ? value : new Date(value);
  const { year, month, day } = philippineParts(now);
  const currentTarget = christmasTarget(year);
  const isChristmasDay = month === 12 && day === 25;
  const isChristmasSeason = isChristmasDay || (month === 12 && day > 25) || (month === 1 && day <= 6);
  return {
    year,
    month,
    day,
    isChristmasDay,
    isChristmasSeason,
    // The landing-page countdown always points to the next upcoming Christmas.
    target: now < currentTarget || isChristmasDay ? currentTarget : christmasTarget(year + 1),
    timezone: 'Asia/Manila',
    utcOffset: 'UTC+8',
  };
}

export function getCountdown(target, now = new Date()) {
  const targetDate = target instanceof Date ? target : new Date(target);
  const nowDate = now instanceof Date ? now : new Date(now);
  const total = Math.max(0, targetDate.getTime() - nowDate.getTime());
  const days = Math.floor(total / 86400000);
  const hours = Math.floor((total % 86400000) / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  return { total, days, hours, minutes, seconds, complete: total === 0 };
}

export function isCardUnlocked(card, now = new Date()) {
  const unlockAt = card?.unlockAt instanceof Date ? card.unlockAt : new Date(card?.unlockAt);
  const nowDate = now instanceof Date ? now : new Date(now);
  return Boolean(unlockAt && !Number.isNaN(unlockAt.getTime()) && nowDate >= unlockAt);
}

export function formatCardDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatUnlockDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'December 25';
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

export function makeCardId() {
  if (globalThis.crypto?.randomUUID) return `xc_${globalThis.crypto.randomUUID().replaceAll('-', '')}`;
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return `xc_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

export function makeOwnerToken() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function hashOwnerToken(token) {
  if (typeof token !== 'string' || token.length < 16 || token.length > 200) return '';
  const data = new TextEncoder().encode(token);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function normalizeCard(card) {
  if (!card) return null;
  return {
    id: card.id,
    recipient: card.recipient,
    recipientKey: card.recipientKey ?? card.recipient_key,
    sender: card.sender || null,
    message: card.message,
    spotifyUrl: parseSpotifyTrack(card.spotifyUrl ?? card.spotify_url ?? '')?.url ?? null,
    template: card.template,
    color: card.color,
    decoration: card.decoration,
    font: card.font,
    ownerTokenHash: card.ownerTokenHash ?? card.owner_token_hash,
    unlockAt: card.unlockAt instanceof Date ? card.unlockAt.toISOString() : new Date(card.unlockAt ?? card.unlock_at).toISOString(),
    createdAt: card.createdAt instanceof Date ? card.createdAt.toISOString() : new Date(card.createdAt ?? card.created_at).toISOString(),
  };
}

export function publicCard(card, now = new Date(), { includeMessage = false } = {}) {
  const normalized = normalizeCard(card);
  const result = {
    id: normalized.id,
    recipient: normalized.recipient,
    sender: normalized.sender,
    template: normalized.template,
    color: normalized.color,
    decoration: normalized.decoration,
    font: normalized.font,
    createdAt: normalized.createdAt,
    unlockAt: normalized.unlockAt,
    unlocked: isCardUnlocked(normalized, now),
  };
  if (includeMessage) {
    result.message = normalized.message;
    result.spotifyUrl = normalized.spotifyUrl;
  }
  return result;
}
