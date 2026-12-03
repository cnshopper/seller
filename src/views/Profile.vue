<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const info = ref({});
const form = ref({ old_password: '', password: '' });
const message = ref('');

onMounted(async () => {
  const res = await api.profile();
  info.value = res.data;
});

const onChange = async () => {
  await api.changePassword(form.value);
  message.value = 'OK';
  form.value = { old_password: '', password: '' };
};
</script>

<template>
  <div class="grid">
    <div class="card">
      <p>{{ info.name }}</p>
      <p>{{ info.email }}</p>
      <p>{{ info.phone }}</p>
      <p>
        {{ info.receiver_name }} {{ info.receiver_phone }}<br />
        {{ info.province }}{{ info.city }}{{ info.district }}{{ info.address }}
      </p>
    </div>
    <div class="card">
      <h3>{{ t('changePassword') }}</h3>
      <input v-model="form.old_password" class="input" type="password" :placeholder="t('oldPassword')" />
      <input v-model="form.password" class="input" type="password" :placeholder="t('newPassword')" />
      <button class="btn" @click="onChange">{{ t('save') }}</button>
      <p class="muted">{{ message }}</p>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.card > * + * {
  margin-top: 10px;
}
@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
