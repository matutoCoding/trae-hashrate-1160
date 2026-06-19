import { db } from '../database';
import { createRoom } from './roomService';
import { createUser } from './userService';
import { resetMonthlyQuotas } from './quotaService';

export function seedData() {
  const roomCount = db.prepare('SELECT COUNT(*) as count FROM pet_rooms').get() as { count: number };
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };

  if (roomCount.count === 0) {
    console.log('正在初始化宠物房数据...');
    const rooms = [
      { room_number: 'A001', room_type: 'standard' as const, size: '2m×2m', daily_price: 80, description: '标准小型宠物间', facilities: '空调,监控,猫爬架' },
      { room_number: 'A002', room_type: 'standard' as const, size: '2m×2m', daily_price: 80, description: '标准小型宠物间', facilities: '空调,监控,猫爬架' },
      { room_number: 'A003', room_type: 'standard' as const, size: '2m×2m', daily_price: 80, description: '标准小型宠物间', facilities: '空调,监控,窝垫' },
      { room_number: 'B101', room_type: 'deluxe' as const, size: '3m×3m', daily_price: 150, description: '豪华中型宠物间', facilities: '空调,监控,猫爬架,玩具,窗户' },
      { room_number: 'B102', room_type: 'deluxe' as const, size: '3m×3m', daily_price: 150, description: '豪华中型宠物间', facilities: '空调,监控,猫爬架,玩具,窗户' },
      { room_number: 'B103', room_type: 'deluxe' as const, size: '3m×3m', daily_price: 150, description: '豪华中型宠物间', facilities: '空调,监控,专属花园视野' },
      { room_number: 'C201', room_type: 'suite' as const, size: '5m×4m', daily_price: 280, description: '尊享宠物套房', facilities: '独立空调,24h监控,大猫爬架,多玩具,专属露台' },
      { room_number: 'C202', room_type: 'suite' as const, size: '5m×4m', daily_price: 280, description: '尊享宠物套房', facilities: '独立空调,24h监控,大猫爬架,多玩具,专属露台' },
    ];
    for (const r of rooms) createRoom(r);
    console.log(`已初始化 ${rooms.length} 间宠物房`);
  }

  if (userCount.count === 0) {
    console.log('正在初始化用户数据...');
    const users = [
      { name: '张伟', phone: '13800138001', wechat_id: 'zhangwei_pet', vip_level: 'platinum' as const },
      { name: '李娜', phone: '13800138002', wechat_id: 'lina_kitty', vip_level: 'gold' as const },
      { name: '王芳', phone: '13800138003', wechat_id: 'wangfang_dog', vip_level: 'gold' as const },
      { name: '刘洋', phone: '13800138004', wechat_id: 'liuyang_cat', vip_level: 'silver' as const },
      { name: '陈静', phone: '13800138005', wechat_id: 'chenjing', vip_level: 'silver' as const },
      { name: '赵磊', phone: '13800138006', vip_level: 'normal' as const },
    ];
    for (const u of users) createUser(u);
    console.log(`已初始化 ${users.length} 位用户`);
  }

  console.log('初始化月卡额度...');
  const result = resetMonthlyQuotas();
  console.log(`已重置 ${result.updated} 位用户的月卡额度`);

  console.log('种子数据初始化完成');
}
