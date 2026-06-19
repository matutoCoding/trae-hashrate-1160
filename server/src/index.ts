import express from 'express';
import cors from 'cors';
import path from 'path';
import { initDatabase } from './database';
import { seedData } from './services/seedService';

import roomsRouter from './routes/rooms';
import bookingsRouter from './routes/bookings';
import quotaRouter from './routes/quota';
import transactionsRouter from './routes/transactions';
import feedingRouter from './routes/feeding';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

app.use(cors());
app.use(express.json());

initDatabase();
seedData();

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '宠物寄养酒店预订系统服务正常',
    timestamp: new Date().toISOString(),
    modules: {
      rooms: '宠物房排期',
      bookings: '冲突校验 & 预订管理',
      quota: '额度管控',
      transactions: '消费明细',
      feeding: '每日喂养打卡'
    }
  });
});

app.use('/api/rooms', roomsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/quota', quotaRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/feeding', feedingRouter);

const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('服务端错误:', err);
  res.status(500).json({
    success: false,
    message: err.message || '服务器内部错误'
  });
});

app.listen(PORT, () => {
  console.log(`\n🐾 宠物寄养酒店预订系统启动成功！`);
  console.log(`📍 API 服务地址: http://localhost:${PORT}/api`);
  console.log(`📊 健康检查: http://localhost:${PORT}/api/health`);
  console.log(`💡 前端页面: http://localhost:${PORT}\n`);
});
