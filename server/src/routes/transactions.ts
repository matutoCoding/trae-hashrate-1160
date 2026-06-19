import { Router } from 'express';
import {
  getTransactions, getTransactionSummary
} from '../services/transactionService';

const router = Router();

router.get('/', (req, res) => {
  try {
    const { user_id, type, start_date, end_date, booking_id } = req.query as any;
    const data = getTransactions({ user_id, type, start_date, end_date, booking_id });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/summary', (req, res) => {
  try {
    const { start_date, end_date, user_id } = req.query as any;
    const data = getTransactionSummary({ start_date, end_date, user_id });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
