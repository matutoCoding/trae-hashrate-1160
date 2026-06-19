<template>
  <div class="app-container">
    <div class="page-header">
      <span class="back-btn" @click="goBack">‹</span>
      <span class="title">新建预订</span>
    </div>

    <div class="page-content">
      <div class="card">
        <div class="card-header">
          <span class="title">选择房间</span>
        </div>
        <div class="card-body">
          <div style="overflow-x: auto;">
            <div class="flex gap-8 flex-wrap">
              <div
                v-for="r in rooms"
                :key="r.id"
                @click="selectRoom(r)"
                class="text-center"
                :style="{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: form.room_id === r.id ? '2px solid var(--wechat-green)' : '1px solid var(--border-color)',
                  background: form.room_id === r.id ? 'var(--wechat-green-light)' : '#fff',
                  minWidth: '80px',
                  cursor: 'pointer',
                  marginBottom: '8px'
                }"
              >
                <div class="text-bold" :class="{ 'text-green': form.room_id === r.id }">{{ r.room_number }}</div>
                <div class="text-small text-muted">{{ r.daily_price }}元</div>
                <div class="text-small">{{ roomTypeMap[r.room_type].label }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">入住时段</span>
        </div>
        <div class="card-body no-padding">
          <div class="form-group">
            <label class="form-label">入住日期 *</label>
            <input type="date" class="form-input" v-model="form.start_date" @change="checkConflict" :min="minDate" />
          </div>
          <div class="form-group">
            <label class="form-label">退房日期 *</label>
            <input type="date" class="form-input" v-model="form.end_date" @change="checkConflict" :min="form.start_date || minDate" />
          </div>
          <div class="form-group" style="background: #FAFAFA;">
            <div class="row-between">
              <span class="text-muted">共计</span>
              <span class="text-bold">{{ daysCount }} 天</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">用户 & 宠物信息</span>
        </div>
        <div class="card-body no-padding">
          <div class="form-group">
            <label class="form-label">选择用户 *</label>
            <select class="form-select" v-model="form.user_id" @change="onUserChange">
              <option value="">请选择用户</option>
              <option v-for="u in users" :key="u.id" :value="u.id">
                {{ u.name }}（{{ vipLevelMap[u.vip_level].label }}，月卡{{ u.monthly_quota }}天）
              </option>
            </select>
          </div>
          <div v-if="currentQuota" class="form-group" style="background: var(--wechat-green-light);">
            <div class="row-between">
              <span>本月剩余额度</span>
              <span class="text-bold text-green">{{ currentQuota.remaining_quota }} / {{ currentQuota.total_quota }} 天</span>
            </div>
            <div class="progress-bar mt-8">
              <div class="progress-bar-fill" :style="{ width: (currentQuota.used_quota / currentQuota.total_quota * 100) + '%' }"></div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">宠物名字 *</label>
            <input class="form-input" v-model="form.pet_name" placeholder="宠物名字" />
          </div>
          <div class="form-group">
            <label class="form-label">宠物类型</label>
            <select class="form-select" v-model="form.pet_type">
              <option value="">请选择</option>
              <option value="猫">猫</option>
              <option value="狗">狗</option>
              <option value="兔">兔</option>
              <option value="其他">其他</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">宠物品种</label>
            <input class="form-input" v-model="form.pet_breed" placeholder="如：英短蓝猫、柯基等" />
          </div>
          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea class="form-textarea" v-model="form.notes" placeholder="饮食偏好、特殊照顾等"></textarea>
          </div>
        </div>
      </div>

      <div v-if="selectedRoom && form.start_date && form.end_date" class="card">
        <div class="card-header">
          <span class="title">费用明细</span>
          <span v-if="hasConflict" class="tag tag-red">时段冲突</span>
        </div>
        <div class="card-body no-padding">
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">房费单价</span>
              <span>¥{{ selectedRoom.daily_price }} × {{ daysCount }} 天</span>
            </div>
          </div>
          <div class="form-group" style="background: var(--wechat-green-light);">
            <div class="row-between">
              <span>月卡额度抵扣</span>
              <span class="text-green">- ¥{{ costDetail.quotaAmount.toFixed(0) }}（{{ costDetail.quotaDays }}天）</span>
            </div>
          </div>
          <div class="form-group" style="background: #FFF4E5;">
            <div class="row-between">
              <span>自费部分</span>
              <span class="text-orange">¥{{ costDetail.selfAmount.toFixed(0) }}（{{ costDetail.selfDays }}天）</span>
            </div>
          </div>
          <div class="form-group" style="background: #F5F5F5;">
            <div class="row-between">
              <span class="text-bold">应付总额</span>
              <span class="text-bold text-orange" style="font-size: 18px;">¥{{ costDetail.total.toFixed(0) }}</span>
            </div>
            <div v-if="currentQuota && form.user_id" class="text-small text-muted mt-8">
              支付后剩余额度: <span class="text-bold text-green">{{ currentQuota.remaining_quota - costDetail.quotaDays }}</span> 天
            </div>
          </div>
        </div>
      </div>

      <div v-if="conflicts.length > 0" class="card">
        <div class="card-header" style="color: var(--danger);">
          <span class="title">⚠️ 时段冲突</span>
        </div>
        <div class="card-body no-padding">
          <div class="list-item" v-for="c in conflicts" :key="c.booking_id">
            <div style="width: 40px; height: 40px; background: #FFEBEE; border-radius: 20px; display: flex; align-items: center; justify-content: center; font-size: 18px; margin-right: 12px;">⚠️</div>
            <div class="flex-1">
              <div class="text-bold">{{ c.user_name }} 的 {{ c.pet_name }}</div>
              <div class="text-small text-muted mt-8">{{ c.start_date }} ~ {{ c.end_date }}</div>
            </div>
          </div>
        </div>
      </div>

      <div style="padding: 12px; margin-bottom: 24px;">
        <button
          class="btn btn-primary btn-block"
          :disabled="!canSubmit || hasConflict"
          @click="submitBooking"
          style="height: 48px; font-size: 16px;"
        >
          {{ hasConflict ? '时段存在冲突' : '确认预订' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, inject, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { roomApi, bookingApi, quotaApi } from '@/api';
import type { PetRoom, User, ConflictInfo } from '@/types';
import { roomTypeMap, vipLevelMap, daysBetween, today } from '@/utils';

const route = useRoute();
const router = useRouter();
const showToast = inject('showToast') as (msg: string) => void;

const rooms = ref<PetRoom[]>([]);
const users = ref<User[]>([]);
const selectedRoom = computed(() => rooms.value.find(r => r.id === form.room_id));
const currentQuota = ref<any>(null);
const conflicts = ref<ConflictInfo[]>([]);
const hasConflict = computed(() => conflicts.value.length > 0);

const minDate = today();

const form = reactive({
  room_id: (route.query.room_id as string) || '',
  user_id: '',
  pet_name: '',
  pet_type: '',
  pet_breed: '',
  start_date: (route.query.start_date as string) || '',
  end_date: (route.query.end_date as string) || '',
  notes: ''
});

const daysCount = computed(() => {
  if (!form.start_date || !form.end_date) return 0;
  return daysBetween(form.start_date, form.end_date);
});

const costDetail = computed(() => {
  if (!selectedRoom.value || daysCount.value <= 0) {
    return { total: 0, quotaDays: 0, quotaAmount: 0, selfDays: 0, selfAmount: 0 };
  }
  const price = selectedRoom.value.daily_price;
  const remaining = currentQuota.value?.remaining_quota || 0;
  const quotaDays = Math.min(daysCount.value, remaining);
  const selfDays = daysCount.value - quotaDays;
  return {
    total: daysCount.value * price,
    quotaDays,
    quotaAmount: quotaDays * price,
    selfDays,
    selfAmount: selfDays * price
  };
});

const canSubmit = computed(() => {
  return form.room_id && form.user_id && form.pet_name && form.start_date && form.end_date && daysCount.value > 0;
});

const loadData = async () => {
  try {
    const [roomRes, userRes] = await Promise.all([roomApi.list(), quotaApi.userList()]);
    if (roomRes.success) rooms.value = roomRes.data || [];
    if (userRes.success) users.value = userRes.data || [];
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

const selectRoom = (r: PetRoom) => {
  form.room_id = r.id;
  checkConflict();
};

const onUserChange = async () => {
  currentQuota.value = null;
  if (form.user_id) {
    try {
      const res = await quotaApi.userQuota(form.user_id);
      if (res.success) currentQuota.value = res.data;
    } catch {}
  }
};

const checkConflict = async () => {
  conflicts.value = [];
  if (!form.room_id || !form.start_date || !form.end_date) return;
  try {
    const res = await bookingApi.checkConflict({
      room_id: form.room_id,
      start_date: form.start_date,
      end_date: form.end_date
    });
    if (res.success && res.data) {
      conflicts.value = res.data.conflicts;
    }
  } catch {}
};

const submitBooking = async () => {
  if (!canSubmit.value || hasConflict.value) return;
  try {
    const res = await bookingApi.create({
      room_id: form.room_id,
      user_id: form.user_id,
      pet_name: form.pet_name,
      pet_type: form.pet_type || undefined,
      pet_breed: form.pet_breed || undefined,
      start_date: form.start_date,
      end_date: form.end_date,
      notes: form.notes || undefined
    });
    if (res.success && res.booking) {
      showToast?.('预订成功');
      setTimeout(() => {
        router.replace(`/booking/${res.booking!.id}`);
      }, 500);
    } else {
      if (res.conflicts) {
        conflicts.value = res.conflicts;
      }
      showToast?.(res.message || '预订失败');
    }
  } catch (e: any) {
    showToast?.(e.message || '预订失败');
  }
};

const goBack = () => router.back();

onMounted(() => {
  loadData();
  if (form.start_date && form.end_date && form.room_id) {
    checkConflict();
  }
});
</script>
