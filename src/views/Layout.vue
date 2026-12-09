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
      <nav class="nav">
        <router-link
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :class="{ active: route.path === item.to || (item.to !== '/' && route.path.startsWith(item.to)) }"
        >
          {{ item.label }}
        </router-link>
      </nav>
    </aside>
    <main class="main">
      <header class="top">
        <div class="top-left">
          <span class="merchant">{{ merchantLabel }}</span>
        </div>
        <div class="actions">
          <select class="input lang" :value="locale" @change="setLocale($event.target.value)">
            <option value="zh">中文</option>
            <option value="en">English</option>
          </select>
          <button class="btn secondary" type="button" @click="onLogout">{{ t('logout') }}</button>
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
  background: var(--bg);
}
.side {
  background: #0b3f3a;
  color: #fff;
  padding: 20px 12px;
  position: sticky;
  top: 0;
  height: 100vh;
}
.brand {
  font-size: 17px;
  font-weight: 700;
  margin: 4px 12px 28px;
  letter-spacing: -0.02em;
}
.nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.nav-item {
  display: block;
  color: rgba(255, 255, 255, 0.78);
  padding: 10px 12px;
  border-radius: 8px;
}
.nav-item.active,
.nav-item:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}
.main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 24px;
  background: #fff;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 30;
}
.merchant {
  font-weight: 600;
}
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
}
.lang {
  width: auto;
  min-width: 110px;
}
.content {
  padding: 20px 24px 28px;
}
@media (max-width: 860px) {
  .shell {
    grid-template-columns: 1fr;
  }
  .side {
    position: static;
    height: auto;
    display: flex;
    gap: 8px;
    overflow-x: auto;
    align-items: center;
  }
  .brand {
    margin: 0 8px 0 0;
    white-space: nowrap;
  }
  .nav {
    flex-direction: row;
  }
  .nav-item {
    white-space: nowrap;
  }
  .content {
    padding: 16px;
  }
}
</style>
