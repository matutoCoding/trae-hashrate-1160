import { Router } from 'express';
import {
  getRoomList, getRoomById, createRoom, updateRoom, deleteRoom,
  getRoomSchedule, getAllRoomsSchedule
} from '../services/roomService';

const router = Router();

router.get('/', (req, res) => {
  try {
    const { status, room_type } = req.query as any;
    const rooms = getRoomList({ status, room_type });
    res.json({ success: true, data: rooms });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const room = getRoomById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: '宠物房不存在' });
    }
    res.json({ success: true, data: room });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/', (req, res) => {
  try {
    const room = createRoom(req.body);
    res.json({ success: true, data: room });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const room = updateRoom(req.params.id, req.body);
    res.json({ success: true, data: room });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    deleteRoom(req.params.id);
    res.json({ success: true, message: '删除成功' });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/:id/schedule', (req, res) => {
  try {
    const { start_date, end_date } = req.query as any;
    const today = new Date().toISOString().split('T')[0];
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const data = getRoomSchedule(
      req.params.id,
      start_date || today,
      end_date || nextMonth.toISOString().split('T')[0]
    );
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/schedule/all', (req, res) => {
  try {
    const { start_date, end_date } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const data = getAllRoomsSchedule(
      start_date || today,
      end_date || nextMonth.toISOString().split('T')[0]
    );
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
