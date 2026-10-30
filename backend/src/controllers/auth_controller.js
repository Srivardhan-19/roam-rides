import { login, registerCustomer } from '../services/auth_service.js';
import { validateLogin, validateSignup } from '../validators/auth_validator.js';

export async function signup(req, res, next) {
  const input = validateSignup(req.body);
  if (typeof input === 'string') return res.status(400).json({ error: input });
  try {
    const result = await registerCustomer(input);
    res.status(201).json(result);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Username or email is already registered.' });
    next(error);
  }
}

export async function signin(req, res, next) {
  const input = validateLogin(req.body);
  if (typeof input === 'string') return res.status(400).json({ error: input });
  try {
    res.json(await login(input));
  } catch (error) {
    if (error.status === 401) return res.status(401).json({ error: error.message });
    next(error);
  }
}
