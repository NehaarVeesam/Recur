import { getCredentials, isAuthenticated } from '../../lib/auth.js';

export default function handler(req, res) {
  try {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ error: 'Method not allowed' });
    }

    if (!isAuthenticated(req)) {
      return res.status(401).json({ authenticated: false });
    }

    return res.status(200).json({
      authenticated: true,
      username: getCredentials().username,
    });
  } catch (err) {
    console.error('auth/me error', err);
    return res.status(500).json({ authenticated: false, error: 'Internal server error' });
  }
}
