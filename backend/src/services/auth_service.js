import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { createCustomerAccount, findAccountById, findAccountByLogin } from '../repositories/accounts_repository.js';

const scrypt = promisify(scryptCallback);
const TOKEN_TTL_SECONDS = 6 * 60 * 60;

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${key.toString('hex')}`;
}

async function verifyPassword(password, encoded) {
  const [scheme, salt, storedHex] = String(encoded || '').split('$');
  if (scheme !== 'scrypt' || !salt || !/^[a-f0-9]{128}$/i.test(storedHex || '')) return false;
  const actual = await scrypt(password, salt, 64);
  const expected = Buffer.from(storedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function tokenSecret() {
  const secret = process.env.AUTH_TOKEN_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_TOKEN_SECRET must be set to a value of at least 32 characters.');
  }
  return secret;
}

function signToken(account) {
  const payload = Buffer.from(JSON.stringify({
    userId: account.user_id,
    role: account.role,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS
  })).toString('base64url');
  const signature = createHmac('sha256', tokenSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyToken(token) {
  const [payload, signature, extra] = String(token || '').split('.');
  if (!payload || !signature || extra) return null;
  const expected = createHmac('sha256', tokenSecret()).update(payload).digest();
  let received;
  try { received = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!Number.isInteger(claims.userId) || !['CUSTOMER', 'STAFF', 'ADMIN'].includes(claims.role) || claims.exp <= Date.now() / 1000) return null;
    return claims;
  } catch { return null; }
}

export async function registerCustomer(input) {
  const passwordHash = await hashPassword(input.password);
  const account = await createCustomerAccount({ ...input, passwordHash });
  return { account, token: signToken(account) };
}

export async function login(input) {
  const account = await findAccountByLogin(input.login);
  if (!account || account.account_status !== 'ACTIVE' || !(await verifyPassword(input.password, account.password_hash))) {
    const error = new Error('Invalid login or password.');
    error.status = 401;
    throw error;
  }
  return {
    account: { user_id: account.user_id, username: account.username, email: account.email, role: account.role },
    token: signToken(account)
  };
}

export async function getActiveAccount(userId) {
  const account = await findAccountById(userId);
  return account?.account_status === 'ACTIVE' ? account : null;
}
