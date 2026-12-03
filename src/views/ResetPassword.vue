<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import * as api from '../api/seller';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const password = ref('');
const message = ref('');
const onSubmit = async () => {
  await api.resetPassword({ token: String(route.query.token || ''), password: password.value });
  message.value = 'OK';
  setTimeout(() => router.push('/login'), 800);
};
</script>

<template>
  <div class="wrap">
    <form class="card form" @submit.prevent="onSubmit">
      <h1>{{ t('resetPassword') }}</h1>
      <input v-model="password" class="input" type="password" :placeholder="t('newPassword')" required />
      <button class="btn">{{ t('save') }}</button>
      <p class="muted">{{ message }}</p>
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
