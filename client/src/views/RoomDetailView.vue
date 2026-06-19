<template>
  <div class="app-container">
    <div class="page-header">
      <span class="back-btn" @click="goBack">‹</span>
      <span class="title">房间详情</span>
    </div>

    <div class="page-content" v-if="room">
      <div class="card">
        <div class="card-body" style="padding: 20px;">
          <div class="row-between">
            <div>
              <div class="text-bold" style="font-size: 24px;">{{ room.room_number }}</div>
              <div class="mt-8">
                <span class="tag" :class="roomTypeMap[room.room_type].color" style="font-size: 13px; padding: 4px 12px;">
                  {{ roomTypeMap[room.room_type].label }}
                </span>
                <span v-if="room.status !== 'available'" class="tag tag-red" style="font-size: 13px; padding: 4px 12px; margin-left: 6px;">
                  {{ room.status === 'maintenance' ? '维护中' : '已禁用' }}
                </span>
              </div>
            </div>
            <div class="text-right">
              <div class="text-orange" style="font-size: 28px; font-weight: 700;">¥{{ room.daily_price }}</div>
              <div class="text-small text-muted">/ 天</div>
            </div>
          </div>

          <div class="divider"></div>

          <div class="row gap-12">
            <div style="flex: 1;">
              <div class="text-small text-muted">规格尺寸</div>
              <div class="mt-8">{{ room.size || '-' }}</div>
            </div>
          </div>

          <div v-if="room.description" class="mt-16">
            <div class="text-small text-muted">房间介绍</div>
            <div class="mt-8">{{ room.description }}</div>
          </div>

          <div v-if="room.facilities" class="mt-16">
            <div class="text-small text-muted">设施配置</div>
            <div class="flex gap-8 flex-wrap mt-8">
              <span v-for="f in facilityList" :key="f" class="tag tag-blue" style="font-size: 12px;">
                {{ f }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">排期日历</span>
          <div class="row gap-8">
            <button class="btn btn-sm btn-default" @click="changeWeek(-1)">上周</button>
            <button class="btn btn-sm btn-default" @click="changeWeek(0)">本周</button>
            <button class="btn btn-sm btn-default" @click="changeWeek(1)">下周</button>
          </div>
        </div>
        <div class="card-body" style="padding: 0; overflow-x: auto;">
          <div v-if="schedule" style="min-width: 560px;">
            <div class="schedule-grid" style="grid-template-columns: repeat(7, 1fr);">
              <div v-for="(d, i) in weekLabels" :key="'h'+i" class="schedule-cell header" style="flex-direction: column;">
                <div>{{ d.monthDay }}</div>
                <div class="text-small" :class="i === 0 || i === 6 ? 'text-red' : 'text-muted'">{{ d.weekday }}</div>
              </div>
              <div
                v-for="(day, di) in schedule.schedule"
                :key="'d'+di"
                class="schedule-cell"
                :class="day.status"
                @click="handleDayClick(day)"
              >
                <div class="text-small text-bold">{{ statusShort(day.status) }}</div>
                <div v-if="day.booking" class="text-small mt-8" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; width: 100%;">
                  {{ day.booking.pet_name }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">预订操作</span>
        </div>
        <div class="card-body">
          <button
            class="btn btn-primary btn-block"
            :disabled="room.status !== 'available'"
            @click="goCreateBooking"
            style="height: 46px; font-size: 16px;"
          >
            {{ room.status === 'available' ? '+ 预订此房间' : '当前房间不可预订' }}
          </button>
          <div v-if="isFeedingEntry" class="mt-12">
            <button class="btn btn-default btn-block" @click="goFeeding" style="height: 44px;">
              🍖 查看今日喂养任务
            </button>
          </div>
        </div>
      </div>

      <div style="height: 24px;"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { roomApi } from '@/api';
import type { PetRoom, RoomSchedule, RoomScheduleItem } from '@/types';
import { roomTypeMap, formatCNDate, addDays, today } from '@/utils';

const route = useRoute();
const router = useRouter();
const showToast = inject('showToast') as (msg: string) => void;

const room = ref<PetRoom | null>(null);
const schedule = ref<RoomSchedule | null>(null);
const weekOffset = ref(0);

const weekStart = computed(() => {
  const d = new Date(today());
  d.setDate(d.getDate() + weekOffset.value * 7);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
});

const weekEnd = computed(() => addDays(weekStart.value, 6));

const weekLabels = computed(() => {
  const labels = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart.value, i);
    labels.push({
      monthDay: date.slice(5),
      weekday: formatCNDate(date).split(' ')[1]
    });
  }
  return labels;
});

const facilityList = computed(() => {
  if (!room.value?.facilities) return [];
  return room.value.facilities.split(/[,，]/).filter(Boolean);
});

const isFeedingEntry = computed(() => true);

const statusShort = (s: string) => {
  const map: Record<string, string> = {
    available: '空闲', booked: '已订', occupied: '入住', maintenance: '维护'
  };
  return map[s] || s;
};

const loadData = async () => {
  const id = route.params.id as string;
  if (!id) return;
  try {
    const [roomRes, scheduleRes] = await Promise.all([
      roomApi.detail(id),
      roomApi.schedule(id, weekStart.value, weekEnd.value)
    ]);
    if (roomRes.success) room.value = roomRes.data || null;
    if (scheduleRes.success) schedule.value = scheduleRes.data || null;
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

const changeWeek = (offset: number) => {
  if (offset === 0) weekOffset.value = 0;
  else weekOffset.value += offset;
  loadData();
};

const handleDayClick = (day: RoomScheduleItem) => {
  if (day.booking) {
    router.push(`/booking/${day.booking.id}`);
  } else if (day.status === 'available' && room.value) {
    router.push({
      path: '/booking/create',
      query: {
        room_id: room.value.id,
        start_date: day.date,
        end_date: day.date
      }
    });
  }
};

const goCreateBooking = () => {
  if (!room.value) return;
  router.push({
    path: '/booking/create',
    query: { room_id: room.value.id }
  });
};

const goFeeding = () => router.push('/feeding');
const goBack = () => router.back();

onMounted(loadData);
</script>
