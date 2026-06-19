<template>
  <div class="app-container">
    <div class="page-header">
      <span class="title">宠物房排期</span>
      <span class="right-btn" @click="showCreateRoom = true">+ 新建</span>
    </div>

    <div class="filter-bar">
      <span
        v-for="t in roomTypes"
        :key="t.value"
        class="filter-chip"
        :class="{ active: filterType === t.value }"
        @click="filterType = t.value; loadData();"
      >{{ t.label }}</span>
    </div>

    <div class="page-content" v-if="allSchedule">
      <div class="section-title">本周排期预览（{{ weekDates[0] }} ~ {{ weekDates[6] }}）</div>
      <div class="card" style="padding: 0; overflow-x: auto;">
        <div style="min-width: 640px;">
          <div class="schedule-grid" style="grid-template-columns: 80px repeat(7, 1fr);">
            <div class="schedule-cell header">房间</div>
            <div v-for="(d, i) in weekLabels" :key="'h'+i" class="schedule-cell header">
              <div>{{ d.monthDay }}</div>
              <div class="text-small text-muted">{{ d.weekday }}</div>
            </div>

            <template v-for="item in allSchedule" :key="item.room.id">
              <div class="schedule-cell room" @click="goRoomDetail(item.room.id)">
                {{ item.room.room_number }}
              </div>
              <div
                v-for="(day, di) in item.schedule.slice(0, 7)"
                :key="item.room.id + '-' + di"
                class="schedule-cell"
                :class="day.status"
                :title="day.booking ? day.booking.pet_name : ''"
                @click="handleCellClick(item, day)"
              >
                <template v-if="day.booking">
                  <div class="text-small">{{ day.booking.pet_name }}</div>
                </template>
                <template v-else>
                  <span class="text-small">{{ statusLabel(day.status) }}</span>
                </template>
              </div>
            </template>
          </div>
        </div>
      </div>

      <div class="section-title">全部宠物房（{{ rooms.length }}）</div>
      <div class="list-item clickable" v-for="room in rooms" :key="room.id" @click="goRoomDetail(room.id)">
        <div style="width: 48px; height: 48px; border-radius: 8px; background: var(--wechat-green-light); display: flex; align-items: center; justify-content: center; font-size: 24px; margin-right: 12px; flex-shrink: 0;">
          {{ roomTypeEmoji(room.room_type) }}
        </div>
        <div class="flex-1">
          <div class="row items-center gap-8">
            <span class="text-bold">{{ room.room_number }}</span>
            <span class="tag" :class="roomTypeMap[room.room_type].color">{{ roomTypeMap[room.room_type].label }}</span>
            <span v-if="room.status !== 'available'" class="tag tag-red">{{ room.status === 'maintenance' ? '维护中' : '已禁用' }}</span>
          </div>
          <div class="text-small text-muted mt-8">
            {{ room.size || '-' }} · ¥{{ room.daily_price }}/天
          </div>
          <div v-if="room.description" class="text-small text-hint mt-8">{{ room.description }}</div>
        </div>
        <span class="text-hint">›</span>
      </div>
    </div>

    <div v-if="showCreateRoom" class="modal-mask" @click.self="showCreateRoom = false">
      <div class="modal-content">
        <div class="modal-header">
          <span class="text-bold" style="font-size: 17px;">新建宠物房</span>
          <span @click="showCreateRoom = false" style="font-size: 20px; color: #888;">✕</span>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">房间号 *</label>
            <input class="form-input" v-model="roomForm.room_number" placeholder="如：A001" />
          </div>
          <div class="form-group">
            <label class="form-label">房型 *</label>
            <select class="form-select" v-model="roomForm.room_type">
              <option value="standard">标准间</option>
              <option value="deluxe">豪华间</option>
              <option value="suite">尊享套房</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">规格尺寸</label>
            <input class="form-input" v-model="roomForm.size" placeholder="如：3m×3m" />
          </div>
          <div class="form-group">
            <label class="form-label">日租金（元）*</label>
            <input type="number" class="form-input" v-model.number="roomForm.daily_price" placeholder="0" />
          </div>
          <div class="form-group">
            <label class="form-label">设施配置</label>
            <input class="form-input" v-model="roomForm.facilities" placeholder="用逗号分隔，如：空调,监控,猫爬架" />
          </div>
          <div class="form-group">
            <label class="form-label">描述</label>
            <textarea class="form-textarea" v-model="roomForm.description" placeholder="房间介绍"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-default btn-block" @click="showCreateRoom = false">取消</button>
          <button class="btn btn-primary btn-block" @click="submitCreateRoom">提交</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue';
import { useRouter } from 'vue-router';
import { roomApi, bookingApi } from '@/api';
import type { PetRoom, RoomSchedule, RoomScheduleItem } from '@/types';
import { roomTypeMap, getWeekDates, formatDate, formatCNDate } from '@/utils';

const router = useRouter();
const showToast = inject('showToast') as (msg: string) => void;

const rooms = ref<PetRoom[]>([]);
const allSchedule = ref<RoomSchedule[]>([]);
const filterType = ref('all');

const roomTypes = [
  { label: '全部', value: 'all' },
  { label: '标准间', value: 'standard' },
  { label: '豪华间', value: 'deluxe' },
  { label: '尊享套房', value: 'suite' }
];

const weekDates = computed(() => getWeekDates());
const weekLabels = computed(() =>
  weekDates.value.map(d => ({
    monthDay: d.slice(5),
    weekday: formatCNDate(d).split(' ')[1]
  }))
);

const statusLabel = (s: string) => {
  const map: Record<string, string> = {
    available: '空闲',
    booked: '预订',
    occupied: '入住',
    maintenance: '维护'
  };
  return map[s] || s;
};

const roomTypeEmoji = (t: string) => {
  const map: Record<string, string> = { standard: '🏡', deluxe: '🛋️', suite: '👑' };
  return map[t] || '🏠';
};

const loadData = async () => {
  try {
    const [roomRes, scheduleRes] = await Promise.all([
      roomApi.list(filterType.value !== 'all' ? { room_type: filterType.value } : undefined),
      roomApi.allSchedule(weekDates.value[0], weekDates.value[6])
    ]);
    if (roomRes.success) rooms.value = roomRes.data || [];
    if (scheduleRes.success) allSchedule.value = scheduleRes.data || [];
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

const goRoomDetail = (id: string) => router.push(`/room/${id}`);

const handleCellClick = (item: RoomSchedule, day: RoomScheduleItem) => {
  if (day.booking) {
    router.push(`/booking/${day.booking.id}`);
  } else if (day.status === 'available') {
    router.push({
      path: '/booking/create',
      query: {
        room_id: item.room.id,
        start_date: day.date,
        end_date: day.date
      }
    });
  }
};

const showCreateRoom = ref(false);
const roomForm = ref({
  room_number: '', room_type: 'standard' as const, size: '',
  daily_price: 80, facilities: '', description: ''
});

const submitCreateRoom = async () => {
  if (!roomForm.value.room_number || !roomForm.value.daily_price) {
    showToast?.('请填写必填项'); return;
  }
  try {
    const res = await roomApi.create(roomForm.value);
    if (res.success) {
      showToast?.('创建成功');
      showCreateRoom.value = false;
      roomForm.value = { room_number: '', room_type: 'standard', size: '', daily_price: 80, facilities: '', description: '' };
      loadData();
    } else {
      showToast?.(res.message || '创建失败');
    }
  } catch (e: any) {
    showToast?.(e.message || '创建失败');
  }
};

onMounted(loadData);
</script>
