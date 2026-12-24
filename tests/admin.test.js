import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_SESSION_DURATION_MS,
  authenticateAdmin,
  createAdminAccount,
  verifyAdminSession,
} from '../shared/admin-auth.js';
import { handleApiRequest } from '../shared/api.js';

const password = 'test-only-strong-password';
const now = new Date('2026-12-24T00:00:00.000Z');

function makeStore() {
  let cards = [{
    id: 'xc_admin_test',
    recipient: 'Maria',
    recipientKey: 'maria',
    sender: 'Ana',
    message: 'Please review this message',
    spotifyUrl: null,
    template: 'classic',
    color: 'ivory',
    decoration: 'tree',
    font: 'serif',
    ownerTokenHash: 'not-used-for-admin-tests',
    unlockAt: new Date('2027-12-24T16:00:00.000Z'),
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
  }];
  let admin = null;
  return {
    kind: 'local',
    async getAdmin() { return admin ? { ...admin } : null; },
    async createAdmin(account) {
      if (admin) return null;
      admin = { ...account };
      return { ...admin };
    },
    async listAllCards() { return cards.map((card) => ({ ...card })); },
    async getCard(id) { return cards.find((card) => card.id === id) || null; },
    async deleteCard(id) {
      const before = cards.length;
      cards = cards.filter((card) => card.id !== id);
      return cards.length !== before;
    },
  };
}

async function request(store, path, { method = 'GET', body, headers = {} } = {}) {
  const response = await handleApiRequest(new Request(`https://cards.test${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json', ...headers } : headers,
    body: body ? JSON.stringify(body) : undefined,
  }), store);
  return { status: response.status, data: await response.json() };
}

test('website admin accounts use salted hashes and expiring sessions', async () => {
  const account = await createAdminAccount({ username: 'council-admin', password }, now);
  assert.equal(account.username, 'council-admin');
  assert.notEqual(account.passwordHash, password);
  assert.ok(account.passwordSalt);
  assert.ok(account.sessionSecret);

  const result = await authenticateAdmin({ username: 'council-admin', password }, account, now);
  assert.equal(result.status, 'ok');
  assert.equal(await verifyAdminSession(result.session.token, account, new Date(now.getTime() + 1000)), true);
  assert.equal(await verifyAdminSession(result.session.token, account, new Date(now.getTime() + ADMIN_SESSION_DURATION_MS + 1)), false);
  assert.equal((await authenticateAdmin({ username: 'council-admin', password: 'wrong-password' }, account, now)).status, 'invalid');
  assert.equal((await authenticateAdmin({ username: 'wrong-user', password }, account, now)).status, 'invalid');
  assert.equal((await authenticateAdmin({ username: 'council-admin', password }, null, now)).status, 'not_configured');
});

test('website setup is one-time and admin list and delete require a session', async () => {
  const store = makeStore();
  const initialStatus = await request(store, '/api/admin/status');
  assert.equal(initialStatus.status, 200);
  assert.equal(initialStatus.data.configured, false);

  const earlyLogin = await request(store, '/api/admin/login', {
    method: 'POST',
    body: { username: 'council-admin', password },
  });
  assert.equal(earlyLogin.status, 409);
  assert.equal(earlyLogin.data.code, 'ADMIN_SETUP_REQUIRED');

  const weakSetup = await request(store, '/api/admin/setup', {
    method: 'POST',
    body: { username: 'council-admin', password: 'short' },
  });
  assert.equal(weakSetup.status, 400);
  assert.equal(await store.getAdmin(), null);

  const setup = await request(store, '/api/admin/setup', {
    method: 'POST',
    body: { username: 'council-admin', password },
  });
  assert.equal(setup.status, 201);
  const token = setup.data.token;
  assert.ok(token);
  const saved = await store.getAdmin();
  assert.ok(saved);
  assert.notEqual(saved.passwordHash, password);

  const configuredStatus = await request(store, '/api/admin/status');
  assert.equal(configuredStatus.data.configured, true);
  const secondSetup = await request(store, '/api/admin/setup', {
    method: 'POST',
    body: { username: 'other-admin', password },
  });
  assert.equal(secondSetup.status, 409);
  assert.equal(secondSetup.data.code, 'ADMIN_EXISTS');

  const deniedList = await request(store, '/api/admin/cards');
  assert.equal(deniedList.status, 401);
  const list = await request(store, '/api/admin/cards', { headers: { 'x-admin-token': token } });
  assert.equal(list.status, 200);
  assert.equal(list.data.cards[0].message, 'Please review this message');
  assert.equal('ownerTokenHash' in list.data.cards[0], false);

  const badLogin = await request(store, '/api/admin/login', {
    method: 'POST',
    body: { username: 'council-admin', password: 'wrong-password' },
  });
  assert.equal(badLogin.status, 401);
  const goodLogin = await request(store, '/api/admin/login', {
    method: 'POST',
    body: { username: 'council-admin', password },
  });
  assert.equal(goodLogin.status, 200);

  const forbiddenDelete = await request(store, '/api/cards/xc_admin_test', { method: 'DELETE' });
  assert.equal(forbiddenDelete.status, 403);
  assert.ok(await store.getCard('xc_admin_test'));

  const deleted = await request(store, '/api/cards/xc_admin_test', {
    method: 'DELETE',
    headers: { 'x-admin-token': token },
  });
  assert.equal(deleted.status, 200);
  assert.equal(await store.getCard('xc_admin_test'), null);
});
