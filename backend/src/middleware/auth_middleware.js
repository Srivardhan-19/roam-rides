import { getActiveAccount, verifyToken } from '../services/auth_service.js';

export async function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Sign in is required.' });

  try {
    const claims = verifyToken(match[1]);
    if (!claims) return res.status(401).json({ error: 'Token is invalid or expired.' });
    const account = await getActiveAccount(claims.userId);
    if (!account || account.role !== claims.role) return res.status(401).json({ error: 'Account is unavailable; sign in again.' });
    req.auth = { userId: account.user_id, role: account.role };
    next();
  } catch (error) { next(error); }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).json({ error: 'Sign in is required.' });
    const isAdminUsingStaffPermission = req.auth.role === 'ADMIN' && roles.includes('STAFF');
    if (!roles.includes(req.auth.role) && !isAdminUsingStaffPermission) {
      return res.status(403).json({ error: 'You do not have permission for this action.' });
    }
    next();
  };
}
