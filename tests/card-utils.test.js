import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getCountdown,
  getChristmasInfo,
  getUnlockAt,
  isCardUnlocked,
  normalizeRecipientKey,
  publicCard,
  validateCardInput,
} from '../shared/card-utils.js';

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

test('locked public cards never include the message', () => {
  const card = {
    id: 'xc_test',
    recipient: 'Maria',
    recipientKey: 'maria',
    sender: 'Ana',
    message: 'secret',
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
  assert.equal(locked.unlocked, false);
  const opened = publicCard(card, new Date('2026-12-25T00:00:00Z'), { includeMessage: true });
  assert.equal(opened.message, 'secret');
});
