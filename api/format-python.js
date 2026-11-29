import { isAuthenticated } from '../lib/auth.js';

export default function handler(req, res) {
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Authentication required' });

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  return res.status(501).json({
    error:
      'Python formatting (Black) is available when running the Recur Node server locally.',
  });
}
