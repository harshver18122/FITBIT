import { getDailySummary } from '../../src/features/health-monitoring/monitoringService.js';
import { getQueryString, parseProfileFromQuery } from './_parse.js';
import type { VercelReq, VercelRes } from './_parse.js';

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const date = getQueryString(req.query, 'date') || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Query param "date" must be YYYY-MM-DD.' });
  }

  const profile = parseProfileFromQuery(req.query);
  const summary = getDailySummary(date, profile);

  return res.status(200).json({ ok: true, summary });
}
