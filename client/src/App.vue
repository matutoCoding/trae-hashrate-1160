<template>
  <div class="app-container">
    <router-view v-slot="{ Component }">
      <keep-alive>
        <component :is="Component" />
      </keep-alive>
    </router-view>

    <div class="tabbar" v-if="showTabbar">
      <div
        v-for="item in tabs"
        :key="item.path"
        class="tabbar-item"
        :class="{ active: currentRoute === item.path }"
        @click="goTo(item.path)"
      >
        <span class="icon">{{ item.icon }}</span>
        <span class="label">{{ item.label }}</span>
      </div>
    </div>

    <div v-if="toast.show" class="toast">{{ toast.message }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, provide, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const tabs = [
  { path: '/schedule', icon: '🏠', label: '排期' },
  { path: '/bookings', icon: '📅', label: '预订' },
  { path: '/quota', icon: '💳', label: '额度' },
  { path: '/transactions', icon: '💰', label: '明细' }
];

const currentRoute = computed(() => route.path);
const showTabbar = computed(() => route.meta.tabbar === true);

const goTo = (path: string) => {
  if (route.path !== path) {
    router.push(path);
  }
};

const toast = reactive({ show: false, message: '' });

const showToast = (msg: string, duration = 2000) => {
  toast.message = msg;
  toast.show = true;
  setTimeout(() => {
    toast.show = false;
  }, duration);
};

provide('showToast', showToast);
</script>
