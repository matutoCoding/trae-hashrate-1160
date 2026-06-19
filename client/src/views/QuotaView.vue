<template>
  <div class="app-container">
    <div class="page-header">
      <span class="title">额度管控</span>
      <span class="right-btn" @click="handleReset">重置本月</span>
    </div>

    <div class="page-content">
      <div class="card" style="margin-bottom: 12px;">
        <div class="card-body" style="padding: 16px;">
          <div class="row-between">
            <div>
              <div class="text-muted text-small">{{ currentYearMonth }}</div>
              <div class="text-bold" style="font-size: 18px; margin-top: 4px;">本月额度概览</div>
            </div>
            <div class="text-right">
              <div class="text-small text-muted">月卡总额度</div>
              <div class="text-bold text-green" style="font-size: 22px;">{{ totalQuota }}</div>
            </div>
          </div>

          <div class="flex gap-12 mt-16">
            <div class="stat-card" style="background: var(--wechat-green-light);">
              <div class="value text-green">{{ usedQuota }}</div>
              <div class="label">已使用</div>
            </div>
            <div class="stat-card" style="background: #FFF4E5;">
              <div class="value text-orange">{{ selfPayCount }}</div>
              <div class="label">自费天数</div>
            </div>
            <div class="stat-card" style="background: #E6F4FF;">
              <div class="value text-blue">{{ remainingQuota }}</div>
              <div class="label">剩余额度</div>
            </div>
          </div>

          <div class="mt-16">
            <div class="row-between text-small mb-8">
              <span class="text-muted">整体使用率</span>
              <span class="text-bold">{{ usageRate }}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar-fill" :style="{ width: usageRate + '%' }"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <span class="title">用户额度明细</span>
          <span class="action" @click="showCreateUser = true">+ 新增用户</span>
        </div>
        <div class="card-body no-padding">
          <div
            class="list-item clickable"
            v-for="q in quotaList"
            :key="q.user_id"
          >
            <div style="width: 44px; height: 44px; border-radius: 22px; background: #F0F0F0; display: flex; align-items: center; justify-content: center; font-size: 20px; margin-right: 12px; flex-shrink: 0;">
              {{ vipLevelMap[q.vip_level].emoji }}
            </div>
            <div class="flex-1">
              <div class="row items-center gap-8">
                <span class="text-bold">{{ q.user_name }}</span>
                <span class="tag" :class="vipLevelMap[q.vip_level].color">
                  {{ vipLevelMap[q.vip_level].label }}
                </span>
              </div>
              <div class="row-between mt-8">
                <div class="text-small">
                  <span class="text-green">已用 {{ q.used_quota }}</span>
                  <span class="text-hint" style="margin: 0 4px;">/</span>
                  <span class="text-muted">总额 {{ q.total_quota }} 天</span>
                </div>
                <div class="text-small">
                  <span :class="q.remaining_quota > 0 ? 'text-blue' : 'text-orange'">
                    剩余 {{ q.remaining_quota }}
                  </span>
                </div>
              </div>
              <div class="progress-bar mt-8">
                <div
                  class="progress-bar-fill"
                  :style="{ width: q.total_quota ? (q.used_quota / q.total_quota * 100) + '%' : '0%', background: getProgressColor(q.used_quota, q.total_quota) }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style="height: 24px;"></div>
    </div>

    <div v-if="showCreateUser" class="modal-mask" @click.self="showCreateUser = false">
      <div class="modal-content">
        <div class="modal-header">
          <span class="text-bold" style="font-size: 17px;">新增用户</span>
          <span @click="showCreateUser = false" style="font-size: 20px; color: #888;">✕</span>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">姓名 *</label>
            <input class="form-input" v-model="userForm.name" placeholder="用户姓名" />
          </div>
          <div class="form-group">
            <label class="form-label">手机号</label>
            <input class="form-input" v-model="userForm.phone" placeholder="手机号" />
          </div>
          <div class="form-group">
            <label class="form-label">会员等级</label>
            <select class="form-select" v-model="userForm.vip_level">
              <option value="normal">普通会员（0天/月）</option>
              <option value="silver">银卡会员（3天/月）</option>
              <option value="gold">金卡会员（7天/月）</option>
              <option value="platinum">铂金会员（15天/月）</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">自定义月卡额度（选填，覆盖等级默认）</label>
            <input type="number" class="form-input" v-model.number="userForm.monthly_quota" placeholder="留空使用等级默认" />
          </div>
          <div class="form-group">
            <label class="form-label">微信ID</label>
            <input class="form-input" v-model="userForm.wechat_id" placeholder="企业微信ID" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-default btn-block" @click="showCreateUser = false">取消</button>
          <button class="btn btn-primary btn-block" @click="submitCreateUser">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue';
import { quotaApi } from '@/api';
import { vipLevelMap } from '@/utils';

const showToast = inject('showToast') as (msg: string) => void;

const quotaList = ref<any[]>([]);
const showCreateUser = ref(false);
const userForm = ref({ name: '', phone: '', vip_level: 'normal' as const, monthly_quota: undefined as number | undefined, wechat_id: '' });

const currentYearMonth = computed(() => {
  const d = new Date();
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
});

const totalQuota = computed(() => quotaList.value.reduce((s, q) => s + q.total_quota, 0));
const usedQuota = computed(() => quotaList.value.reduce((s, q) => s + q.used_quota, 0));
const remainingQuota = computed(() => quotaList.value.reduce((s, q) => s + q.remaining_quota, 0));
const selfPayCount = computed(() => {
  let count = 0;
  quotaList.value.forEach(q => {
    if (q.used_quota > q.base_monthly_quota) count += (q.used_quota - q.base_monthly_quota);
  });
  return count;
});
const usageRate = computed(() => totalQuota.value ? Math.round(usedQuota.value / totalQuota.value * 100) : 0);

const getProgressColor = (used: number, total: number) => {
  if (!total) return '#ddd';
  const rate = used / total;
  if (rate >= 1) return '#FA5151';
  if (rate >= 0.8) return '#FF9F0A';
  return '#07C160';
};

const loadData = async () => {
  try {
    const res = await quotaApi.quotaList();
    if (res.success) quotaList.value = res.data || [];
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

const handleReset = async () => {
  if (!confirm('确定要重置所有用户本月额度吗？此操作不可撤销。')) return;
  try {
    const res = await quotaApi.resetQuotas();
    if (res.success) {
      showToast?.(res.message || '重置成功');
      loadData();
    }
  } catch (e: any) {
    showToast?.(e.message || '重置失败');
  }
};

const submitCreateUser = async () => {
  if (!userForm.value.name) { showToast?.('请填写姓名'); return; }
  try {
    const formData = { ...userForm.value };
    if (formData.monthly_quota === undefined || isNaN(formData.monthly_quota as any)) {
      delete (formData as any).monthly_quota;
    }
    const res = await quotaApi.createUser(formData);
    if (res.success) {
      showToast?.('创建成功');
      showCreateUser.value = false;
      userForm.value = { name: '', phone: '', vip_level: 'normal', monthly_quota: undefined, wechat_id: '' };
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
