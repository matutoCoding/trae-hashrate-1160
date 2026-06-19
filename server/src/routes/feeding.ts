import { Router } from 'express';
import {
  getFeedingRecords, checkInFeeding, getTodayFeedingSummary
} from '../services/feedingService';

const router = Router();

router.get('/', (req, res) => {
  try {
    const { booking_id, room_id, feeding_date, start_date, end_date, status } = req.query as any;
    const data = getFeedingRecords({ booking_id, room_id, feeding_date, start_date, end_date, status });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/summary/today', (req, res) => {
  try {
    const { date } = req.query as any;
    const data = getTodayFeedingSummary(date as string);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/check', (req, res) => {
  try {
    const { operator, food_type, food_amount, notes } = req.body;
    if (!operator) {
      return res.status(400).json({ success: false, message: '操作人必填' });
    }
    const result = checkInFeeding(req.params.id, operator, food_type, food_amount, notes);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
