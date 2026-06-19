import { Router } from 'express';
import {
  createBooking, cancelBooking, getBookingList, getBookingById,
  updateBookingStatus, paySelfAmount
} from '../services/bookingService';
import { checkRoomConflict } from '../services/conflictService';

const router = Router();

router.get('/', (req, res) => {
  try {
    const { user_id, room_id, status, start_date, end_date } = req.query as any;
    const bookings = getBookingList({ user_id, room_id, status, start_date, end_date });
    res.json({ success: true, data: bookings });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const booking = getBookingById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: '预订不存在' });
    }
    res.json({ success: true, data: booking });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/', (req, res) => {
  try {
    const result = createBooking(req.body);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/check-conflict', (req, res) => {
  try {
    const { room_id, start_date, end_date, exclude_booking_id } = req.body;
    const result = checkRoomConflict(room_id, start_date, end_date, exclude_booking_id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/cancel', (req, res) => {
  try {
    const { reason } = req.body;
    const result = cancelBooking(req.params.id, reason);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/check-in', (req, res) => {
  try {
    const result = updateBookingStatus(req.params.id, 'checked_in');
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json({ ...result, message: '入住成功' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/check-out', (req, res) => {
  try {
    const result = updateBookingStatus(req.params.id, 'checked_out');
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json({ ...result, message: '退房成功' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/pay', (req, res) => {
  try {
    const result = paySelfAmount(req.params.id);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
