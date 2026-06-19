<template>
  <div class="app-container">
    <div class="page-header">
      <span class="back-btn" @click="goBack">‹</span>
      <span class="title">预订详情</span>
    </div>

    <div class="page-content" v-if="booking">
      <div class="card">
        <div class="card-body" style="padding: 20px;">
          <div class="row-between">
            <div class="row items-center gap-8">
              <span class="text-bold" style="font-size: 18px;">{{ booking.user_name }}</span>
              <span class="tag" :class="vipColor">{{ vipLabel }}</span>
            </div>
            <span class="tag" :class="bookingStatusMap[booking.booking_status].color" style="font-size: 13px; padding: 4px 12px;">
              {{ bookingStatusMap[booking.booking_status].label }}
            </span>
          </div>

          <div class="row items-center gap-12 mt-16">
            <div style="width: 48px; height: 48px; border-radius: 24px; background: #FFF4E5; display: flex; align-items: center; justify-content: center; font-size: 24px;">🐾</div>
            <div class="flex-1">
              <div class="text-bold" style="font-size: 17px;">{{ booking.pet_name }}</div>
              <div class="text-small text-muted mt-8">
                {{ booking.pet_type || '-' }}
                <span v-if="booking.pet_breed"> · {{ booking.pet_breed }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">房间信息</span>
        </div>
        <div class="card-body no-padding" @click="goRoomDetail" style="cursor: pointer;">
          <div class="list-item">
            <div style="width: 44px; height: 44px; border-radius: 22px; background: var(--wechat-green-light); display: flex; align-items: center; justify-content: center; font-size: 22px; margin-right: 12px;">🏠</div>
            <div class="flex-1">
              <div class="text-bold" style="font-size: 17px;">{{ room?.room_number }}</div>
              <div class="text-small text-muted mt-8">
                {{ room ? roomTypeMap[room.room_type].label : '-' }}
                <span v-if="room?.size"> · {{ room.size }}</span>
              </div>
              <div v-if="room?.daily_price" class="text-small text-orange mt-8">¥{{ room.daily_price }} / 天</div>
            </div>
            <span class="text-hint">›</span>
          </div>
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">入住时间</span>
              <span class="text-bold">{{ booking.start_date }}</span>
            </div>
          </div>
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">退房时间</span>
              <span class="text-bold">{{ booking.end_date }}</span>
            </div>
          </div>
          <div class="form-group" style="background: #FAFAFA;">
            <div class="row-between">
              <span class="text-muted">寄养天数</span>
              <span class="text-bold">{{ booking.days_count }} 天</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">费用信息</span>
        </div>
        <div class="card-body no-padding">
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">房费总额</span>
              <span>¥{{ booking.total_amount.toFixed(2) }}</span>
            </div>
          </div>
          <div v-if="booking.quota_used > 0" class="form-group" style="background: var(--wechat-green-light);">
            <div class="row-between">
              <span>月卡额度抵扣</span>
              <span class="text-green">- ¥{{ booking.paid_amount.toFixed(2) }}（{{ booking.quota_used }}天）</span>
            </div>
          </div>
          <div v-if="booking.self_paid_amount > 0" class="form-group" style="background: #FFF4E5;">
            <div class="row-between">
              <span>自费部分</span>
              <span class="text-orange">¥{{ booking.self_paid_amount.toFixed(2) }}</span>
            </div>
          </div>
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">支付方式</span>
              <span class="tag" :class="paymentSourceMap[booking.payment_source].color">
                {{ paymentSourceMap[booking.payment_source].label }}
              </span>
            </div>
          </div>
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">支付状态</span>
              <span class="tag" :class="paymentStatusMap[booking.payment_status].color">
                {{ paymentStatusMap[booking.payment_status].label }}
              </span>
            </div>
          </div>
          <div class="form-group" style="background: #F5F5F5;">
            <div class="row-between">
              <span class="text-bold">应付总额</span>
              <span class="text-bold text-orange" style="font-size: 18px;">¥{{ booking.total_amount.toFixed(2) }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="booking.notes" class="card">
        <div class="card-header">
          <span class="title">备注</span>
        </div>
        <div class="card-body">
          <div style="line-height: 1.7;">{{ booking.notes }}</div>
        </div>
      </div>

      <div v-if="booking.booking_status === 'cancelled'" class="card">
        <div class="card-header" style="color: var(--danger);">
          <span class="title">取消信息</span>
        </div>
        <div class="card-body no-padding">
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">取消时间</span>
              <span>{{ booking.cancelled_at }}</span>
            </div>
          </div>
          <div class="form-group">
            <div class="row-between">
              <span class="text-muted">取消原因</span>
              <span>{{ booking.cancel_reason || '用户取消' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">操作</span>
        </div>
        <div class="card-body">
          <div class="flex gap-8 mb-12" v-if="showActionButtons">
            <button
              v-if="booking.booking_status === 'confirmed'"
              class="btn btn-primary flex-1"
              @click="handleCheckIn"
            >办理入住</button>
            <button
              v-if="booking.booking_status === 'checked_in'"
              class="btn btn-primary flex-1"
              @click="handleCheckOut"
            >办理退房</button>
            <button
              v-if="booking.self_paid_amount > 0 && booking.payment_status !== 'paid'"
              class="btn btn-primary flex-1"
              @click="handlePay"
            >支付自费</button>
          </div>
          <div class="flex gap-8" v-if="booking.booking_status !== 'cancelled' && booking.booking_status !== 'checked_out'">
            <button
              class="btn btn-danger btn-block"
              @click="showCancelModal = true"
            >取消预订</button>
          </div>
          <div v-if="booking.booking_status === 'checked_in'" class="mt-12">
            <button class="btn btn-default btn-block" @click="goFeeding">
              🍖 喂养打卡（查看今日任务）
            </button>
          </div>
        </div>
      </div>

      <div style="height: 24px;"></div>
    </div>

    <div v-if="showCancelModal" class="modal-mask" @click.self="showCancelModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <span class="text-bold" style="font-size: 17px;">取消预订</span>
          <span @click="showCancelModal = false" style="font-size: 20px; color: #888;">✕</span>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">取消原因</label>
            <textarea class="form-textarea" v-model="cancelReason" placeholder="请输入取消原因（选填）"></textarea>
          </div>
          <div class="form-group" style="background: var(--wechat-green-light); border: none;">
            <div class="text-small" style="line-height: 1.7;">
              <div>⚠️ 取消预订后：</div>
              <div>• 占用的月卡额度将返还给用户</div>
              <div>• 该房间时段将被释放，可重新预订</div>
              <div>• 已支付的自费部分按退款处理</div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-default btn-block" @click="showCancelModal = false">再想想</button>
          <button class="btn btn-danger btn-block" @click="confirmCancel">确认取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { roomApi, bookingApi, quotaApi } from '@/api';
import type { Booking, PetRoom, User } from '@/types';
import {
  bookingStatusMap, paymentStatusMap, paymentSourceMap,
  roomTypeMap, vipLevelMap
} from '@/utils';

const route = useRoute();
const router = useRouter();
const showToast = inject('showToast') as (msg: string) => void;

const booking = ref<Booking | null>(null);
const room = ref<PetRoom | null>(null);
const user = ref<User | null>(null);

const showCancelModal = ref(false);
const cancelReason = ref('');

const showActionButtons = computed(() => {
  const b = booking.value;
  if (!b) return false;
  if (b.booking_status === 'cancelled' || b.booking_status === 'checked_out') return false;
  return true;
});

const vipLabel = computed(() => user.value ? vipLevelMap[user.value.vip_level].label : '');
const vipColor = computed(() => user.value ? vipLevelMap[user.value.vip_level].color : 'tag-gray');

const loadData = async () => {
  const id = route.params.id as string;
  if (!id) return;
  try {
    const res = await bookingApi.detail(id);
    if (res.success && res.data) {
      booking.value = res.data;
      const [roomRes, userRes] = await Promise.all([
        roomApi.detail(res.data.room_id),
        quotaApi.userList()
      ]);
      if (roomRes.success) room.value = roomRes.data || null;
      if (userRes.success && userRes.data) {
        user.value = userRes.data.find(u => u.id === res.data!.user_id) || null;
      }
    }
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

const goRoomDetail = () => {
  if (room.value) router.push(`/room/${room.value.id}`);
};

const goFeeding = () => router.push('/feeding');
const goBack = () => router.back();

const handleCheckIn = async () => {
  if (!booking.value) return;
  try {
    const res = await bookingApi.checkIn(booking.value.id);
    if (res.success) {
      showToast?.('入住成功');
      loadData();
    } else {
      showToast?.(res.message || '操作失败');
    }
  } catch (e: any) { showToast?.(e.message || '操作失败'); }
};

const handleCheckOut = async () => {
  if (!booking.value) return;
  try {
    const res = await bookingApi.checkOut(booking.value.id);
    if (res.success) {
      showToast?.('退房成功');
      loadData();
    } else {
      showToast?.(res.message || '操作失败');
    }
  } catch (e: any) { showToast?.(e.message || '操作失败'); }
};

const handlePay = async () => {
  if (!booking.value) return;
  if (!confirm('确认支付自费部分吗？')) return;
  try {
    const res = await bookingApi.pay(booking.value.id);
    if (res.success) {
      showToast?.(`支付成功 ¥${res.paidAmount?.toFixed(2) || booking.value.self_paid_amount}`);
      loadData();
    } else {
      showToast?.(res.message || '支付失败');
    }
  } catch (e: any) { showToast?.(e.message || '支付失败'); }
};

const confirmCancel = async () => {
  if (!booking.value) return;
  try {
    const res = await bookingApi.cancel(booking.value.id, cancelReason.value || undefined);
    if (res.success) {
      showToast?.(res.message || '取消成功');
      showCancelModal.value = false;
      loadData();
    } else {
      showToast?.(res.message || '取消失败');
    }
  } catch (e: any) { showToast?.(e.message || '取消失败'); }
};

onMounted(loadData);
</script>
