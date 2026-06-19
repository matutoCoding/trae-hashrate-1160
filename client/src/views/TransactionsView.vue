<template>
  <div class="app-container">
    <div class="page-header">
      <span class="title">消费明细</span>
    </div>

    <div class="page-content">
      <div class="card" style="margin-bottom: 12px;">
        <div class="card-body" style="padding: 16px;">
          <div class="flex gap-12">
            <div class="stat-card" style="background: #E6F4FF;">
              <div class="value text-blue">¥{{ summary.total_amount.toFixed(0) }}</div>
              <div class="label">总营收</div>
            </div>
            <div class="stat-card" style="background: var(--wechat-green-light);">
              <div class="value text-green">¥{{ summary.total_quota_amount.toFixed(0) }}</div>
              <div class="label">额度抵扣</div>
            </div>
            <div class="stat-card" style="background: #FFF4E5;">
              <div class="value text-orange">¥{{ summary.total_self_amount.toFixed(0) }}</div>
              <div class="label">自费收入</div>
            </div>
          </div>
          <div class="row-between mt-16 text-small">
            <div>
              <span class="text-muted">订单数:</span>
              <span class="text-bold" style="margin-left: 6px;">{{ summary.total_count }}</span>
            </div>
            <div>
              <span class="text-muted">退款金额:</span>
              <span class="text-bold text-red" style="margin-left: 6px;">¥{{ summary.total_refund.toFixed(0) }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="filter-bar">
        <span
          v-for="t in typeList"
          :key="t.value"
          class="filter-chip"
          :class="{ active: filterType === t.value }"
          @click="filterType = t.value; loadData();"
        >{{ t.label }}</span>
      </div>

      <div class="card" style="margin-top: 0;">
        <div class="card-header">
          <span class="title">明细记录</span>
          <span class="text-small text-muted">{{ transactions.length }}条</span>
        </div>
        <div class="card-body no-padding">
          <div v-if="transactions.length === 0" class="empty">
            <div class="icon">📋</div>
            <div>暂无记录</div>
          </div>
          <div class="list-item" v-for="t in transactions" :key="t.id">
            <div style="width: 42px; height: 42px; border-radius: 21px; background: #F5F5F5; display: flex; align-items: center; justify-content: center; font-size: 18px; margin-right: 12px; flex-shrink: 0;">
              {{ typeEmoji(t.type) }}
            </div>
            <div class="flex-1 min-w-0">
              <div class="row-between">
                <span class="text-bold">{{ t.user_name }}</span>
                <span
                  class="text-bold"
                  :class="t.amount >= 0 ? 'text-orange' : 'text-green'"
                  style="font-size: 16px;"
                >
                  {{ t.amount >= 0 ? '+' : '' }}¥{{ Math.abs(t.amount).toFixed(0) }}
                </span>
              </div>
              <div class="text-small text-muted mt-8" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ t.description }}
              </div>
              <div class="row-between mt-8">
                <div class="text-small">
                  <span class="tag" :class="transactionTypeMap[t.type].color" style="font-size: 11px;">
                    {{ transactionTypeMap[t.type].label }}
                  </span>
                  <span v-if="t.room_number" class="tag tag-gray" style="font-size: 11px; margin-left: 4px;">
                    {{ t.room_number }}
                  </span>
                </div>
                <span class="text-small text-hint">{{ t.transaction_date }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style="height: 24px;"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, inject } from 'vue';
import { transactionApi } from '@/api';
import type { Transaction } from '@/types';
import { transactionTypeMap } from '@/utils';

const showToast = inject('showToast') as (msg: string) => void;

const transactions = ref<Transaction[]>([]);
const summary = reactive({
  total_count: 0, total_amount: 0, total_quota_amount: 0,
  total_self_amount: 0, total_refund: 0, by_type: {} as any
});
const filterType = ref('all');

const typeList = [
  { label: '全部', value: 'all' },
  { label: '预订', value: 'booking' },
  { label: '退款', value: 'refund' },
  { label: '额度抵扣', value: 'quota_deduct' },
  { label: '自费', value: 'self_pay' }
];

const typeEmoji = (type: string) => {
  const map: Record<string, string> = {
    booking: '📅', refund: '↩️', quota_deduct: '🎫', self_pay: '💳', overtime: '⏰'
  };
  return map[type] || '💰';
};

const loadData = async () => {
  try {
    const [listRes, sumRes] = await Promise.all([
      transactionApi.list(filterType.value !== 'all' ? { type: filterType.value } : undefined),
      transactionApi.summary()
    ]);
    if (listRes.success) transactions.value = listRes.data || [];
    if (sumRes.success && sumRes.data) {
      Object.assign(summary, sumRes.data);
    }
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

onMounted(loadData);
</script>
