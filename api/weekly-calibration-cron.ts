import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleCronTask } from '../src/server/cronApiHandler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && req.headers.authorization && req.headers.authorization !== `Bearer ${cronSecret}`) {
      console.warn('[Vercel Cron] Request carried non-matching Authorization header');
    }

    const result = await handleCronTask('weekly-calibration');
    return res.status(result.success ? 200 : 500).json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      job: 'weekly-calibration',
      error: error instanceof Error ? error.message : 'Unexpected Vercel weekly calibration cron failure',
    });
  }
}
