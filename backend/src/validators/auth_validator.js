const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[A-Za-z0-9_]{3,30}$/;

export function validateSignup(body = {}) {
  const fullName = String(body.full_name || '').trim();
  const username = String(body.username || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const phone = String(body.phone || '').trim();

  if (fullName.length < 2 || fullName.length > 120) return 'Full name must be 2–120 characters.';
  if (!usernamePattern.test(username)) return 'Username must be 3–30 letters, numbers, or underscores.';
  if (email.length > 254 || !emailPattern.test(email)) return 'Enter a valid email address.';
  if (password.length < 8 || password.length > 128) return 'Password must be 8–128 characters.';
  if (phone.length > 30) return 'Phone must be 30 characters or fewer.';

  return { fullName, username, email, password, phone };
}

export function validateLogin(body = {}) {
  const login = String(body.login || '').trim();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!login || login.length > 254 || !password || password.length > 128) {
    return 'Enter your username or email and password.';
  }
  return { login, password };
}
