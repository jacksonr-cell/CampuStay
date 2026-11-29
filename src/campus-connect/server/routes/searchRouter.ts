import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';

export const searchRouter = Router();

searchRouter.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const entity = String(req.query.entity || 'all').toLowerCase();

    if (q.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Search query parameter "q" must be at least 2 characters'
      });
    }

    const result = await campusStayRepo.searchGlobal(q, entity);
    res.json({
      success: true,
      query: q,
      entity,
      took: result.took,
      count: result.count,
      items: result.items
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Search query failed' });
  }
});
