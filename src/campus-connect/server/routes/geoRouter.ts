import { Router } from 'express';
import { campusStayRepo } from '../../../db/repository.ts';

export const geoRouter = Router();

geoRouter.get('/universities', async (_req, res) => {
  try {
    const universities = await campusStayRepo.getUniversities();
    res.json({ success: true, count: universities.length, data: universities });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load universities' });
  }
});

geoRouter.get('/universities/:id', async (req, res) => {
  try {
    const university = await campusStayRepo.getUniversity(req.params.id);
    if (!university) {
      return res.status(404).json({ success: false, error: 'University not found' });
    }
    res.json({ success: true, data: university });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load university' });
  }
});
