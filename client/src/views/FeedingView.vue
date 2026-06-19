<template>
  <div class="app-container">
    <div class="page-header">
      <span class="back-btn" @click="goBack">‹</span>
      <span class="title">每日喂养打卡</span>
    </div>

    <div class="page-content">
      <div class="card" style="margin-bottom: 12px;">
        <div class="card-body" style="padding: 16px;">
          <div class="row-between">
            <div>
              <div class="text-muted text-small">打卡日期</div>
              <div class="text-bold" style="font-size: 18px; margin-top: 4px;">{{ todayLabel }}</div>
            </div>
            <div class="text-right">
              <div class="text-small text-muted">完成率</div>
              <div class="text-bold text-green" style="font-size: 22px;">{{ summary.completion_rate }}%</div>
            </div>
          </div>

          <div class="flex gap-12 mt-16">
            <div class="stat-card" style="background: #F5F5F5;">
              <div class="value">{{ summary.total }}</div>
              <div class="label">总任务</div>
            </div>
            <div class="stat-card" style="background: var(--wechat-green-light);">
              <div class="value text-green">{{ summary.completed }}</div>
              <div class="label">已完成</div>
            </div>
            <div class="stat-card" style="background: #FFEBEE;">
              <div class="value text-red">{{ summary.pending }}</div>
              <div class="label">待打卡</div>
            </div>
          </div>

          <div class="progress-bar mt-16">
            <div class="progress-bar-fill" :style="{ width: summary.completion_rate + '%' }"></div>
          </div>
        </div>
      </div>

      <div class="filter-bar">
        <span
          v-for="s in statusList"
          :key="s.value"
          class="filter-chip"
          :class="{ active: filterStatus === s.value }"
          @click="filterStatus = s.value"
        >{{ s.label }}</span>
      </div>

      <div class="card" style="margin-top: 0;">
        <div class="card-header">
          <span class="title">喂养任务列表</span>
        </div>
        <div class="card-body no-padding">
          <div v-if="filteredRecords.length === 0" class="empty">
            <div class="icon">🍖</div>
            <div>暂无任务</div>
          </div>
          <div
            class="list-item"
            v-for="r in filteredRecords"
            :key="r.id"
          >
            <div style="width: 42px; height: 42px; border-radius: 21px; background: #F5F5F5; display: flex; align-items: center; justify-content: center; font-size: 20px; margin-right: 12px; flex-shrink: 0;">
              {{ feedingTypeMap[r.feeding_type].emoji }}
            </div>
            <div class="flex-1">
              <div class="row-between">
                <div class="row items-center gap-8">
                  <span class="text-bold">{{ feedingTypeMap[r.feeding_type].label }}</span>
                  <span class="text-small text-muted">{{ r.feeding_time }}</span>
                </div>
                <span class="tag" :class="r.status === 'completed' ? 'tag-green' : 'tag-orange'">
                  {{ r.status === 'completed' ? '已完成' : '待打卡' }}
                </span>
              </div>
              <div class="row mt-8 gap-8 flex-wrap">
                <span class="tag tag-blue" style="font-size: 11px;">房间 {{ r.room_number }}</span>
                <span class="tag tag-gray" style="font-size: 11px;">{{ r.pet_name }}</span>
              </div>
              <div v-if="r.status === 'completed'" class="text-small text-muted mt-8">
                操作人: {{ r.operator }}
                <span v-if="r.food_type"> · 食物: {{ r.food_type }}</span>
                <span v-if="r.food_amount"> · 分量: {{ r.food_amount }}</span>
              </div>
            </div>
            <button
              v-if="r.status !== 'completed'"
              class="btn btn-primary btn-sm"
              style="margin-left: 8px;"
              @click="openCheckModal(r)"
            >打卡</button>
          </div>
        </div>
      </div>

      <div style="height: 24px;"></div>
    </div>

    <div v-if="showCheckModal" class="modal-mask" @click.self="showCheckModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <span class="text-bold" style="font-size: 17px;">喂养打卡确认</span>
          <span @click="showCheckModal = false" style="font-size: 20px; color: #888;">✕</span>
        </div>
        <div class="modal-body" v-if="currentRecord">
          <div class="form-group">
            <label class="form-label">任务</label>
            <div class="text-bold" style="padding: 10px 12px; background: #F5F5F5; border-radius: 4px;">
              {{ feedingTypeMap[currentRecord.feeding_type].emoji }}
              {{ feedingTypeMap[currentRecord.feeding_type].label }} ·
              房间 {{ currentRecord.room_number }} ·
              宠物 {{ currentRecord.pet_name }}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">操作人 *</label>
            <input class="form-input" v-model="checkForm.operator" placeholder="请输入操作人姓名" />
          </div>
          <div class="form-group">
            <label class="form-label">食物类型</label>
            <select class="form-select" v-model="checkForm.food_type">
              <option value="">请选择</option>
              <option value="干粮">干粮</option>
              <option value="湿粮">湿粮</option>
              <option value="混合">混合</option>
              <option value="零食">零食</option>
              <option value="水">水</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">食物分量</label>
            <input class="form-input" v-model="checkForm.food_amount" placeholder="如：50g，300ml" />
          </div>
          <div class="form-group">
            <label class="form-label">备注</label>
            <textarea class="form-textarea" v-model="checkForm.notes" placeholder="宠物状态、特殊情况等"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-default btn-block" @click="showCheckModal = false">取消</button>
          <button class="btn btn-primary btn-block" @click="submitCheck">确认打卡</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, inject } from 'vue';
import { useRouter } from 'vue-router';
import { feedingApi } from '@/api';
import type { FeedingRecord } from '@/types';
import { feedingTypeMap, formatCNDate, today } from '@/utils';

const router = useRouter();
const showToast = inject('showToast') as (msg: string) => void;

const records = ref<FeedingRecord[]>([]);
const summary = reactive({
  date: '', total: 0, completed: 0, pending: 0, completion_rate: 0,
  by_room: {}, by_type: {}, records: []
});
const filterStatus = ref('all');

const statusList = [
  { label: '全部', value: 'all' },
  { label: '待打卡', value: 'pending' },
  { label: '已完成', value: 'completed' }
];

const todayLabel = computed(() => formatCNDate(today()));

const filteredRecords = computed(() => {
  if (filterStatus.value === 'all') return records.value;
  return records.value.filter(r => r.status === filterStatus.value);
});

const loadData = async () => {
  try {
    const [sumRes, listRes] = await Promise.all([
      feedingApi.summary(),
      feedingApi.list({ feeding_date: today() })
    ]);
    if (sumRes.success && sumRes.data) {
      Object.assign(summary, sumRes.data);
    }
    if (listRes.success) records.value = listRes.data || [];
  } catch (e: any) {
    showToast?.(e.message || '加载失败');
  }
};

const showCheckModal = ref(false);
const currentRecord = ref<FeedingRecord | null>(null);
const checkForm = reactive({ operator: '', food_type: '', food_amount: '', notes: '' });

const openCheckModal = (r: FeedingRecord) => {
  currentRecord.value = r;
  checkForm.operator = '';
  checkForm.food_type = '';
  checkForm.food_amount = '';
  checkForm.notes = '';
  showCheckModal.value = true;
};

const submitCheck = async () => {
  if (!currentRecord.value || !checkForm.operator) {
    showToast?.('请填写操作人'); return;
  }
  try {
    const res = await feedingApi.checkIn(currentRecord.value.id, { ...checkForm });
    if (res.success) {
      showToast?.('打卡成功');
      showCheckModal.value = false;
      loadData();
    } else {
      showToast?.(res.message || '打卡失败');
    }
  } catch (e: any) {
    showToast?.(e.message || '打卡失败');
  }
};

const goBack = () => router.back();

onMounted(loadData);
</script>
