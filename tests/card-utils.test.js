import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCountdown,
  getChristmasInfo,
  getUnlockAt,
  isCardUnlocked,
  normalizeRecipientKey,
  parseSpotifyTrack,
  publicCard,
  validateCardInput,
  validateCardPatch,
} from '../shared/card-utils.js';

const SPOTIFY_ID = '4cOdK2wGLETKBW3PvgPWqT';
const SPOTIFY_URL = `https://open.spotify.com/track/${SPOTIFY_ID}`;

test('Christmas midnight is calculated in Philippine Time', () => {
  const before = new Date('2026-12-24T15:59:59.000Z');
  const midnight = new Date('2026-12-24T16:00:00.000Z');
  assert.equal(getChristmasInfo(before).isChristmasDay, false);
  assert.equal(getChristmasInfo(midnight).isChristmasDay, true);
  assert.equal(getChristmasInfo(midnight).target.toISOString(), midnight.toISOString());
  assert.equal(getCountdown(midnight, midnight).complete, true);
  assert.equal(isCardUnlocked({ unlockAt: midnight }, before), false);
  assert.equal(isCardUnlocked({ unlockAt: midnight }, midnight), true);
});

test('cards created after Christmas wait for the following year', () => {
  assert.equal(getUnlockAt(new Date('2026-12-24T04:00:00Z')).toISOString(), '2026-12-24T16:00:00.000Z');
  assert.equal(getUnlockAt(new Date('2026-12-26T04:00:00Z')).toISOString(), '2027-12-24T16:00:00.000Z');
  assert.equal(getUnlockAt(new Date('2026-12-25T04:00:00Z')).toISOString(), '2026-12-24T16:00:00.000Z');
});

test('recipient matching is case-insensitive and whitespace-normalized', () => {
  assert.equal(normalizeRecipientKey('  MARIA   santos '), 'maria santos');
});

test('card input is validated and markup characters are removed', () => {
  const card = validateCardInput({
    recipient: ' <Maria> ',
    sender: 'Ana',
    message: 'Merry <b>Christmas</b>!',
    template: 'classic',
    color: 'ivory',
    decoration: 'tree',
    font: 'serif',
  });
  assert.equal(card.recipient, 'Maria');
  assert.equal(card.message, 'Merry Christmas!');
  assert.throws(() => validateCardInput({ ...card, recipient: '' }), /required/);
  assert.throws(() => validateCardInput({ ...card, color: 'not-a-color' }), /valid color/);
});

test('Spotify track links are validated and canonicalized', () => {
  const parsed = parseSpotifyTrack(`${SPOTIFY_URL}?si=tracking&nd=1`);
  assert.equal(parsed.id, SPOTIFY_ID);
  assert.equal(parsed.url, SPOTIFY_URL);
  assert.equal(parsed.embedUrl, `https://open.spotify.com/embed/track/${SPOTIFY_ID}?utm_source=generator&theme=0`);
  assert.equal(parseSpotifyTrack(`open.spotify.com/intl-de/track/${SPOTIFY_ID}`)?.url, SPOTIFY_URL);
  assert.equal(parseSpotifyTrack(`spotify:track:${SPOTIFY_ID}`)?.url, SPOTIFY_URL);

  for (const value of [
    `https://open.spotify.com/album/${SPOTIFY_ID}`,
    'https://open.spotify.com/track/not-an-id',
    `https://example.com/track/${SPOTIFY_ID}`,
    `https://open.spotify.com/track/${SPOTIFY_ID}/extra`,
    'not a link',
  ]) {
    assert.equal(parseSpotifyTrack(value), null, value);
  }
});

test('Spotify soundtrack is optional and validated with card input', () => {
  const input = {
    recipient: 'Maria',
    message: 'Merry Christmas!',
    template: 'classic',
    color: 'ivory',
    decoration: 'tree',
    font: 'serif',
  };
  assert.equal(validateCardInput(input).spotifyUrl, null);
  assert.equal(validateCardInput({ ...input, spotifyUrl: '   ' }).spotifyUrl, null);
  assert.equal(validateCardInput({ ...input, spotifyUrl: `${SPOTIFY_URL}?si=share` }).spotifyUrl, SPOTIFY_URL);
  assert.throws(
    () => validateCardInput({ ...input, spotifyUrl: 'https://open.spotify.com/playlist/abc' }),
    (error) => error.field === 'spotifyUrl',
  );
  assert.throws(
    () => validateCardInput({ ...input, spotifyUrl: 42 }),
    (error) => error.field === 'spotifyUrl',
  );
});

test('Spotify edits can preserve, replace, or clear the soundtrack', () => {
  const existing = {
    recipient: 'Maria',
    message: 'Merry Christmas!',
    spotifyUrl: SPOTIFY_URL,
    template: 'classic',
    color: 'ivory',
    decoration: 'tree',
    font: 'serif',
  };
  assert.equal(validateCardPatch({}, existing).spotifyUrl, SPOTIFY_URL);
  assert.equal(validateCardPatch({ spotifyUrl: '' }, existing).spotifyUrl, null);
  const otherId = '1234567890123456789012';
  assert.equal(validateCardPatch({ spotifyUrl: `https://open.spotify.com/track/${otherId}` }, existing).spotifyUrl, `https://open.spotify.com/track/${otherId}`);
});

test('locked public cards never include the message', () => {
  const card = {
    id: 'xc_test',
    recipient: 'Maria',
    recipientKey: 'maria',
    sender: 'Ana',
    message: 'secret',
    spotifyUrl: SPOTIFY_URL,
    template: 'classic',
    color: 'ivory',
    decoration: 'tree',
    font: 'serif',
    ownerTokenHash: 'hash',
    createdAt: new Date('2026-12-01T00:00:00Z'),
    unlockAt: new Date('2026-12-24T16:00:00Z'),
  };
  const locked = publicCard(card, new Date('2026-12-01T00:00:00Z'));
  assert.equal('message' in locked, false);
  assert.equal('spotifyUrl' in locked, false);
  assert.equal(locked.unlocked, false);
  const opened = publicCard(card, new Date('2026-12-25T00:00:00Z'), { includeMessage: true });
  assert.equal(opened.message, 'secret');
  assert.equal(opened.spotifyUrl, SPOTIFY_URL);
});
