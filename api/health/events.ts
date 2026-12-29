import { processRawEvent } from '../../src/features/health-monitoring/monitoringService.js';
import type { RawHealthEvent } from '../../src/features/health-monitoring/types.js';
import type { VercelReq, VercelRes } from './_parse.js';

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body: unknown = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  // Support either a single RawHealthEvent or { events: RawHealthEvent[] }
  const rawList: unknown[] = Array.isArray((body as { events?: unknown[] })?.events)
    ? ((body as { events: unknown[] }).events)
    : body
    ? [body]
    : [];

  if (rawList.length === 0) {
    return res.status(400).json({ error: 'No health event payload provided.' });
  }

  const results = rawList.map((item) => processRawEvent(item as RawHealthEvent));
  const accepted = results.filter((r) => r.accepted);
  const rejected = results.filter((r) => !r.accepted);

  if (accepted.length === 0) {
    return res.status(400).json({
      ok: false,
      error: rejected[0]?.reason || 'All events failed validation.',
      rejected,
    });
  }

  return res.status(200).json({
    ok: true,
    accepted_count: accepted.length,
    rejected_count: rejected.length,
    segments: accepted.flatMap((r) => r.segments),
    rejected,
  });
}
