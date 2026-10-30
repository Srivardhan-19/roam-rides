export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const TOKEN_KEY = 'roam_auth_token';
const ACCOUNT_KEY = 'roam_account';

export function getSavedSession() {
  try {
    const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || 'null');
    const token = localStorage.getItem(TOKEN_KEY);
    return account && token ? { account, token } : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(session.account));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ACCOUNT_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status}).`);
  return body;
}

export async function loginAccount(login, password) {
  const session = await apiRequest('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ login, password })
  });
  saveSession(session);
  return session;
}

export async function signupAccount(values) {
  const session = await apiRequest('/api/auth/signup', {
    method: 'POST', body: JSON.stringify(values)
  });
  saveSession(session);
  return session;
}
