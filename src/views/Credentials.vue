<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const info = ref({});
const webhookUrl = ref('');
const code = ref('');
const scene = ref('app_secret');
const secretOnce = ref('');
const message = ref('');
const tasks = ref([]);

const load = async () => {
  const [c, w] = await Promise.all([api.credentials(), api.webhookTasks({ page: 1, page_size: 20 })]);
  info.value = c.data;
  webhookUrl.value = c.data.webhook_url || '';
  tasks.value = w.data?.list || [];
};
onMounted(load);

const onSend = async () => {
  await api.sendSecretCode({ scene: scene.value });
  message.value = 'OK';
};

const onReset = async () => {
  secretOnce.value = '';
  if (scene.value === 'app_secret') {
    const res = await api.resetAppSecret({ code: code.value });
    secretOnce.value = res.data.app_secret;
  } else {
    const res = await api.resetWebhookSecret({ code: code.value });
    secretOnce.value = res.data.webhook_secret;
  }
  code.value = '';
};

const onSaveWebhook = async () => {
  await api.saveWebhook({ webhook_url: webhookUrl.value });
  message.value = 'saved';
  load();
};

const onTest = async () => {
  const res = await api.testWebhook();
  message.value = JSON.stringify(res.data);
};
</script>

<template>
  <div class="grid">
    <div class="card">
      <p>Merchant: {{ info.merchant_no }}</p>
      <p>app_key: {{ info.app_key }}</p>
      <label>{{ t('webhookUrl') }}</label>
      <input v-model="webhookUrl" class="input" />
      <div class="actions">
        <button class="btn" @click="onSaveWebhook">{{ t('save') }}</button>
        <button class="btn secondary" @click="onTest">{{ t('testWebhook') }}</button>
      </div>
    </div>
    <div class="card">
      <select v-model="scene" class="input">
        <option value="app_secret">app_secret</option>
        <option value="webhook_secret">webhook_secret</option>
      </select>
      <button class="btn secondary" @click="onSend">{{ t('sendCode') }}</button>
      <input v-model="code" class="input" :placeholder="t('verifyCode')" />
      <button class="btn" @click="onReset">
        {{ scene === 'app_secret' ? t('resetAppSecret') : t('resetWebhookSecret') }}
      </button>
      <p v-if="secretOnce" class="warn">{{ t('copyOnce') }}<br />{{ secretOnce }}</p>
      <p class="muted">{{ message }}</p>
    </div>
    <div class="card wide">
      <table class="table">
        <thead>
          <tr>
            <th>Event</th>
            <th>{{ t('status') }}</th>
            <th>HTTP</th>
            <th>Error</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in tasks" :key="idx">
            <td>{{ row.event }}</td>
            <td>{{ row.status }}</td>
            <td>{{ row.http_status }}</td>
            <td>{{ row.last_error }}</td>
            <td>{{ row.created_at }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.wide {
  grid-column: 1 / -1;
}
.actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
.card > * + * {
  margin-top: 10px;
}
</style>
