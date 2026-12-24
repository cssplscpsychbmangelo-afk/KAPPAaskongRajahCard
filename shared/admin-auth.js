export const ADMIN_SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

const ADMIN_TOKEN_PATTERN = /^admin\.(\d+)\.([a-f0-9]{64})$/;
const PBKDF2_ITERATIONS = 100000;

function nowMilliseconds(now) {
  const date = now instanceof Date ? now : new Date(now);
  const milliseconds = date.getTime();
  if (!Number.isFinite(milliseconds)) throw new Error('Invalid date');
  return milliseconds;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length % 2 !== 0 || !/^[a-f0-9]+$/i.test(value)) {
    throw new Error('Invalid stored admin credential format');
  }
  return new Uint8Array(value.match(/.{2}/g).map((byte) => Number.parseInt(byte, 16)));
}

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

async function sha256(value) {
  const data = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

async function pbkdf2(password, salt) {
  const encoder = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256,
  );
  return new Uint8Array(bits);
}

async function hmacSha256(value, key) {
  const encoder = new TextEncoder();
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(value));
  return bytesToHex(new Uint8Array(signature));
}

function constantTimeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function sessionPayload(expiresAt, account) {
  // Bind the session to the account. Changing the account invalidates sessions.
  return `admin.${account.username}.${expiresAt}`;
}

export function normalizeAdmin(account) {
  if (!account) return null;
  const createdAt = account.createdAt instanceof Date
    ? account.createdAt.toISOString()
    : new Date(account.createdAt ?? account.created_at).toISOString();
  return {
    id: account.id || 'primary',
    username: account.username,
    passwordHash: account.passwordHash ?? account.password_hash,
    passwordSalt: account.passwordSalt ?? account.password_salt,
    sessionSecret: account.sessionSecret ?? account.session_secret,
    createdAt,
  };
}

export async function createAdminAccount(input = {}, now = new Date()) {
  const username = typeof input.username === 'string' ? input.username.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!username || username.length > 80 || !password || password.length < 8 || password.length > 200) {
    throw new Error('Choose a username and a password between 8 and 200 characters.');
  }
  const passwordSalt = randomBytes(16);
  const passwordHash = await pbkdf2(password, passwordSalt);
  return normalizeAdmin({
    id: 'primary',
    username,
    passwordHash: bytesToHex(passwordHash),
    passwordSalt: bytesToHex(passwordSalt),
    sessionSecret: bytesToHex(randomBytes(32)),
    createdAt: nowMilliseconds(now),
  });
}

export async function createAdminSession(account, now = new Date()) {
  if (!account?.sessionSecret) throw new Error('Admin account is not configured.');
  const expiresAt = nowMilliseconds(now) + ADMIN_SESSION_DURATION_MS;
  const signature = await hmacSha256(sessionPayload(expiresAt, account), account.sessionSecret);
  return {
    token: `admin.${expiresAt}.${signature}`,
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

export async function authenticateAdmin(input = {}, account = null, now = new Date()) {
  if (!account) return { status: 'not_configured' };
  const username = typeof input.username === 'string' ? input.username.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!username || !password || username.length > 80 || password.length > 200) {
    return { status: 'invalid' };
  }

  const [suppliedUsernameHash, expectedUsernameHash] = await Promise.all([
    sha256(username),
    sha256(account.username),
  ]);
  const usernameMatches = constantTimeEqual(suppliedUsernameHash, expectedUsernameHash);
  let passwordMatches = false;
  try {
    const suppliedHash = await pbkdf2(password, hexToBytes(account.passwordSalt));
    passwordMatches = constantTimeEqual(bytesToHex(suppliedHash), account.passwordHash);
  } catch {
    passwordMatches = false;
  }
  if (!usernameMatches || !passwordMatches) return { status: 'invalid' };

  return { status: 'ok', session: await createAdminSession(account, now) };
}

export async function verifyAdminSession(token, account = null, now = new Date()) {
  if (!account?.sessionSecret || typeof token !== 'string') return false;
  const match = ADMIN_TOKEN_PATTERN.exec(token);
  if (!match) return false;

  const currentTime = nowMilliseconds(now);
  const expiresAt = Number(match[1]);
  if (
    !Number.isSafeInteger(expiresAt)
    || expiresAt <= currentTime
    || expiresAt > currentTime + ADMIN_SESSION_DURATION_MS
  ) return false;

  const expectedSignature = await hmacSha256(sessionPayload(expiresAt, account), account.sessionSecret);
  return constantTimeEqual(expectedSignature, match[2]);
}
