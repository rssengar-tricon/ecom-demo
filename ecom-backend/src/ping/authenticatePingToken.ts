import axios from 'axios';
import { Request, Response, NextFunction } from 'express';
import { getPingConfig } from '../config/ping';

interface AuthenticatedRequest extends Request {
  user?: any;
}

export async function authenticatePingToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Allow OPTIONS requests for CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(204).send();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }
  const token = authHeader.split(' ')[1];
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
