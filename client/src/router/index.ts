import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/schedule'
  },
  {
    path: '/schedule',
    name: 'Schedule',
    component: () => import('@/views/ScheduleView.vue'),
    meta: { title: '宠物房排期', tabbar: true }
  },
  {
    path: '/bookings',
    name: 'Bookings',
    component: () => import('@/views/BookingsView.vue'),
    meta: { title: '预订管理', tabbar: true }
  },
  {
    path: '/quota',
    name: 'Quota',
    component: () => import('@/views/QuotaView.vue'),
    meta: { title: '额度管控', tabbar: true }
  },
  {
    path: '/transactions',
    name: 'Transactions',
    component: () => import('@/views/TransactionsView.vue'),
    meta: { title: '消费明细', tabbar: true }
  },
  {
    path: '/feeding',
    name: 'Feeding',
    component: () => import('@/views/FeedingView.vue'),
    meta: { title: '喂养打卡' }
  },
  {
    path: '/room/:id',
    name: 'RoomDetail',
    component: () => import('@/views/RoomDetailView.vue'),
    meta: { title: '房间详情' }
  },
  {
    path: '/booking/create',
    name: 'CreateBooking',
    component: () => import('@/views/CreateBookingView.vue'),
    meta: { title: '新建预订' }
  },
  {
    path: '/booking/:id',
    name: 'BookingDetail',
    component: () => import('@/views/BookingDetailView.vue'),
    meta: { title: '预订详情' }
  }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes
});

export default router;
