<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { setLocale } from '../i18n';
import * as api from '../api/seller';

const { t, locale } = useI18n();
const router = useRouter();
const form = ref({ merchant_no: '', password: '' });
const error = ref('');
const loading = ref(false);

const onSubmit = async () => {
  error.value = '';
  loading.value = true;
  try {
    const res = await api.login(form.value);
    localStorage.setItem('cn_seller_token', res.data.token);
    localStorage.setItem('cn_seller_no', res.data.merchant_no || form.value.merchant_no);
    localStorage.setItem('cn_seller_name', res.data.name || '');
    router.push('/');
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="wrap">
    <form class="card form" @submit.prevent="onSubmit">
      <div class="head">
        <h1>{{ t('appName') }}</h1>
        <select class="input lang" :value="locale" @change="setLocale($event.target.value)">
          <option value="zh">中文</option>
          <option value="en">English</option>
        </select>
      </div>
      <label>{{ t('merchantNo') }}</label>
      <input v-model="form.merchant_no" class="input" required />
      <label>{{ t('password') }}</label>
      <input v-model="form.password" class="input" type="password" required />
      <p v-if="error" class="err">{{ error }}</p>
      <button class="btn" :disabled="loading">{{ t('login') }}</button>
      <router-link to="/forgot-password">{{ t('forgot') }}</router-link>
    </form>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
}
.form {
  width: min(420px, 100%);
  display: grid;
  gap: 10px;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.lang {
  width: auto;
}
.err {
  color: var(--danger);
  margin: 0;
}
</style>
