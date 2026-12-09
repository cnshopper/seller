<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter, useRoute } from 'vue-router';
import { setLocale } from '../i18n';
import * as api from '../api/seller';

const { t, locale } = useI18n();
const router = useRouter();
const route = useRoute();
const merchantLabel = ref(
  localStorage.getItem('cn_seller_name') || localStorage.getItem('cn_seller_no') || ''
);

const nav = computed(() => [
  { to: '/', label: t('dashboard') },
  { to: '/balance', label: t('balance') },
  { to: '/products', label: t('products') },
  { to: '/suppliers', label: t('suppliers') },
  { to: '/orders', label: t('orders') },
  { to: '/shipments', label: t('shipments') },
  { to: '/credentials', label: t('credentials') },
  { to: '/profile', label: t('profile') },
]);

const onLogout = async () => {
  try {
    await api.logout();
  } catch (_) {}
  localStorage.removeItem('cn_seller_token');
  router.push('/login');
};
</script>

<template>
  <div class="shell">
    <aside class="side">
      <div class="brand">{{ t('appName') }}</div>
      <router-link
        v-for="item in nav"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        :class="{ active: route.path === item.to || (item.to !== '/' && route.path.startsWith(item.to)) }"
      >
        {{ item.label }}
      </router-link>
    </aside>
    <main class="main">
      <header class="top">
        <div class="muted">{{ merchantLabel }}</div>
        <div class="actions">
          <select class="input lang" :value="locale" @change="setLocale($event.target.value)">
            <option value="zh">中文</option>
            <option value="en">English</option>
          </select>
          <button class="btn secondary" @click="onLogout">{{ t('logout') }}</button>
        </div>
      </header>
      <section class="content">
        <router-view />
      </section>
    </main>
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: 220px 1fr;
  min-height: 100vh;
}
.side {
  background: #0f766e;
  color: #fff;
  padding: 20px 12px;
}
.brand {
  font-size: 18px;
  font-weight: 700;
  margin: 8px 12px 24px;
}
.nav-item {
  display: block;
  color: rgba(255, 255, 255, 0.85);
  padding: 10px 12px;
  border-radius: 8px;
  margin-bottom: 4px;
}
.nav-item.active,
.nav-item:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}
.main {
  display: flex;
  flex-direction: column;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
}
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
}
.lang {
  width: auto;
}
.content {
  padding: 0 24px 24px;
}
@media (max-width: 860px) {
  .shell {
    grid-template-columns: 1fr;
  }
  .side {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    align-items: center;
  }
  .brand {
    margin: 0 8px 0 0;
    white-space: nowrap;
  }
  .nav-item {
    white-space: nowrap;
    margin: 0;
  }
}
</style>
