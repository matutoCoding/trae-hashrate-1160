<template>
  <div class="app-container">
    <div class="page-header">
      <span class="title">预订管理</span>
      <span class="right-btn" @click="goCreate">+ 预订</span>
    </div>

    <div class="filter-bar">
      <span
        v-for="s in statusList"
        :key="s.value"
        class="filter-chip"
        :class="{ active: filterStatus === s.value }"
        @click="filterStatus = s.value; loadData();"
      >{{ s.label }}<span v-if="s.count !== undefined" class="badge" style="margin-left: 4px;">{{ s.count }}</span></span>
    </div>

    <div class="page-content">
      <div v-if="bookings.length === 0" class="empty">
        <div class="icon">📅</div>
        <div>暂无预订记录</div>
      </div>

      <div
        v-for="b in bookings"
        :key="b.id"
        class="card"
        style="margin-bottom: 12px;"
        @click="goDetail(b.id)"
      >
        <div class="card-header">
          <div class="row items-center gap-8">
            <span class="text-bold">{{ b.user_name }}</span>
            <span class="text-muted">的宠物</span>
            <span class="text-bold text-green">{{ b.pet_name }}</span>
          </div>
          <span class="tag" :class="bookingStatusMap[b.booking_status].color">
            {{ bookingStatusMap[b.booking_status].label }}
          </span>
        </div>
        <div class="card-body">
          <div class="row items-center gap-12" style="margin-bottom: 10px;">
            <span style="font-size: 20px;">🏠</span>
            <div class="flex-1">
              <div class="text-bold">{{ roomMap[b.room_id]?.room_number || '-' }}</div>
              <div class="text-small text-muted">{{ roomMap[b.room_id] ? roomTypeMap[roomMap[b.room_id].room_type].label : '' }}</div>
            </div>
            <div class="text-right">
              <div class="text-bold text-orange" style="font-size: 17px;">¥{{ b.total_amount.toFixed(0) }}</div>
              <div class="text-small" :class="paymentStatusMap[b.payment_status].color">
                {{ paymentStatusMap[b.payment_status].label }}
              </div>
            </div>
          </div>

          <div class="divider"></div>

          <div class="row-between items-center" style="margin-top: 10px;">
            <div class="text-small">
              <span class="text-muted">入住:</span> {{ b.start_date }}
              <span class="text-hint" style="margin: 0 6px;">→</span>
              <span class="text-muted">退房:</span> {{ b.end_date }}
            </div>
            <div class="row gap-8">
              <span class="tag" :class="paymentSourceMap[b.payment_source].color" style="font-size: 11px;">
                {{ paymentSourceMap[b.payment_source].label }}
              </span>
              <span class="tag tag-gray" style="font-size: 11px;">{{ b.days_count }}天</span>
            </div>
          </div>

          <div v-if="b.quota_used > 0 || b.self_paid_amount > 0" class="mt-12">
            <div v-if="b.quota_used > 0" class="text-small" style="color: var(--wechat-green);">
              月卡额度抵扣 {{ b.quota_used }} 天
            </div>
            <div v-if="b.self_paid_amount > 0" class="text-small" style="color: var(--warning);">
              自费金额 ¥{{ b.self_paid_amount.toFixed(0) }}
              <span v-if="b.payment_status !== 'paid'" class="text-red">（待支付）</span>
            </div>
          </div>

          <div v-if="b.booking_status === 'cancelled'" class="mt-12">
            <div class="text-small text-red">取消原因: {{ b.cancel_reason || '用户取消' }}</div>
          </div>
        </div>
      </div>

      <div style="height: 24px;"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue';
import { useRouter } from 'vue-router';
import { roomApi, bookingApi } from '@/api';
import type { Booking, PetRoom } from '@/types';
import { bookingStatusMap, paymentStatusMap, paymentSourceMap, roomTypeMap } from '@/utils';

const router = useRouter();
const showToast = inject('showToast') as (msg: string) => void;

const bookings = ref<Booking[]>([]);
const rooms = ref<PetRoom[]>([]);
const filterStatus = ref('all');

const statusList = computed(() => {
  const base = [
    { label: '全部', value: 'all', count: bookings.value.length },
    { label: '已确认', value: 'confirmed', count: bookings.value.filter(b => b.booking_status === 'confirmed').length },
    { label: '入住中', value: 'checked_in', count: bookings.value.filter(b => b.booking_status === 'checked_in').length },
    { label: '已退房', value: 'checked_out', count: bookings.value.filter(b => b.booking_status === 'checked_out').length },
    { label: '已取消', value: 'cancelled', count: bookings.value.filter(b => b.booking_status === 'cancelled').length }
  ];
  return base;
});

const roomMap = computed(() => {
  const m: Record<string, PetRoom> = {};
  rooms.value.forEach(r => { m[r.id] = r; });
  return m;
});

const loadData = async () => {
  try {
    const [roomRes, bookRes] = await Promise.all([
      roomApi.list(),
      bookingApi.list(filterStatus.value !== 'all' ? { status: filterStatus.value } : undefined)
    ]);
    if (roomRes.success) rooms.value = roomRes.data || [];
    if (bookRes.success) bookings.value = bookRes.data || [];
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

const goCreate = () => router.push('/booking/create');
const goDetail = (id: string) => router.push(`/booking/${id}`);

onMounted(loadData);
</script>
