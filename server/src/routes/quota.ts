import { Router } from 'express';
import {
  getUserQuotaSummary, getAllUsersQuotaSummary,
  resetMonthlyQuotas, getOrCreateMonthlyQuota
} from '../services/quotaService';
import { getUserList, getUserById, createUser, updateUser } from '../services/userService';

const router = Router();

router.get('/users', (req, res) => {
  try {
    const { vip_level } = req.query as any;
    const users = getUserList({ vip_level });
    res.json({ success: true, data: users });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/users', (req, res) => {
  try {
    const user = createUser(req.body);
    res.json({ success: true, data: user });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/users/:id', (req, res) => {
  try {
    const user = updateUser(req.params.id, req.body);
    res.json({ success: true, data: user });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/quotas', (req, res) => {
  try {
    const { year, month } = req.query as any;
    const y = year ? parseInt(year) : undefined;
    const m = month ? parseInt(month) : undefined;
    const data = getAllUsersQuotaSummary(y, m);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/users/:userId/quota', (req, res) => {
  try {
    const data = getUserQuotaSummary(req.params.userId);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/users/:userId/quota/detail', (req, res) => {
  try {
    const { year, month } = req.query as any;
    const y = year ? parseInt(year) : undefined;
    const m = month ? parseInt(month) : undefined;
    const data = getOrCreateMonthlyQuota(req.params.userId, y, m);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/quotas/reset', (req, res) => {
  try {
    const { year, month } = req.body;
    const y = year ? parseInt(year) : undefined;
    const m = month ? parseInt(month) : undefined;
    const result = resetMonthlyQuotas(y, m);
    res.json({
      success: true,
      message: `成功重置 ${result.updated} 位用户的月卡额度`,
      data: result
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
