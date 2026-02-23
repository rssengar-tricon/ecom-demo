import axios from 'axios';
import { Request, Response, NextFunction } from 'express';
import { getPingConfig } from '../config/ping';

interface AuthenticatedRequest extends Request {
  user?: any;
}

// Paths relative to app.use("/api", ...) mount
const PUBLIC_AUTH_PATHS = ['/login', '/callback', '/test-login'];

export async function authenticatePingToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Allow OPTIONS requests for CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(204).send();
  }

  // Allow unauthenticated access to login and callback (Ping redirects here)
  if (PUBLIC_AUTH_PATHS.some((p) => req.path === p)) {
    return next();
  }

  // Accept token from cookie (backend login flow) or Authorization header (legacy/client)
  const tokenFromCookie = req.cookies?.auth_token;
  const authHeader = req.headers.authorization;
  const tokenFromHeader = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
  const token = tokenFromCookie || tokenFromHeader;

  if (!token) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header or auth_token cookie' });
  }

  // E2E bypass: accept magic token when E2E_AUTH_BYPASS=1 (no Ping introspect)
  if (process.env.E2E_AUTH_BYPASS === '1' && token === process.env.E2E_TEST_TOKEN) {
    const email = process.env.E2E_TEST_USER_EMAIL || 'e2e@test.example';
    req.user = { email, sub: 'e2e-test', scope: process.env.PING_SCOPE || '', 'https://informa.com/jwt/claims': { role: 'user' } };
    return next();
  }

  try {
    const config = getPingConfig();
    const basicAuth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
    const response = await axios.post(config.introspectUrl, `token=${token}`, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${basicAuth}`
      }
    });
    if (response.data.active) {
      req.user = response.data;

      // Authorization check: require a specific scope
      const requiredScope = config.scope;
      const scopes = (response.data.scope || '').split(' ');
      if (!scopes.includes(requiredScope)) {
        return res.status(403).json({ error: 'Forbidden: insufficient scope' });
      }

      const requiredRoles = ['user'];
      const claims = response.data['https://informa.com/jwt/claims'] || {};
      const userRole = claims.role;
      if (!requiredRoles.includes(userRole)) {
        return res.status(403).json({ error: 'Forbidden: insufficient role' });
      }
      return next();
    } else {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  } catch (error) {
    return res.status(401).json({ error: 'Token introspection failed' });
  }
}
