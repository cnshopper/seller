<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const merchantNo = ref('');
const message = ref('');
const onSubmit = async () => {
  const res = await api.forgotPassword({ merchant_no: merchantNo.value });
  message.value = res.data?.message || 'OK';
};
</script>

<template>
  <div class="wrap">
    <form class="card form" @submit.prevent="onSubmit">
      <h1>{{ t('forgot') }}</h1>
      <input v-model="merchantNo" class="input" :placeholder="t('merchantNo')" required />
      <button class="btn">{{ t('sendCode') }}</button>
      <p class="muted">{{ message }}</p>
      <router-link to="/login">{{ t('login') }}</router-link>
    </form>
  </div>
</template>

<style scoped>
.wrap {
  min-height: 100vh;
  display: grid;
  place-items: center;
}
.form {
  width: min(420px, 100%);
  display: grid;
  gap: 12px;
}
</style>
