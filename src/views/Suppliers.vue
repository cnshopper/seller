<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const platform = ref('alibaba');
const keyword = ref('');
const list = ref([]);
const loading = ref(false);
const message = ref('');

const onSearch = async () => {
  message.value = '';
  if (!keyword.value.trim()) {
    message.value = t('keywordRequired');
    return;
  }
  loading.value = true;
  try {
    const res = await api.searchSuppliers({
      platform: platform.value,
      keyword: keyword.value.trim(),
    });
    list.value = res.data?.list || [];
    if (!list.value.length) {
      message.value = t('noResult');
    }
  } catch (e) {
    list.value = [];
    message.value = e.message;
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="grid">
    <div class="card">
      <h3>{{ t('suppliers') }}</h3>
      <p class="muted">{{ t('suppliersHint') }}</p>
      <label>{{ t('platform') }}</label>
      <select v-model="platform" class="input">
        <option value="alibaba">alibaba / 1688</option>
      </select>
      <label>{{ t('keyword') }}</label>
      <input v-model="keyword" class="input" type="text" maxlength="40" @keyup.enter="onSearch" />
      <div class="actions">
        <button class="btn" :disabled="loading" @click="onSearch">{{ t('search') }}</button>
      </div>
      <p v-if="message" class="warn">{{ message }}</p>
    </div>

    <div class="card wide">
      <h3>{{ t('searchResult') }}</h3>
      <table class="table">
        <thead>
          <tr>
            <th>supplier_id</th>
            <th>{{ t('name') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.supplier_id">
            <td>{{ row.supplier_id }}</td>
            <td>{{ row.name || '-' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 16px;
}
.wide {
  grid-column: 1 / -1;
}
.actions {
  margin-top: 12px;
}
label {
  display: block;
  margin: 10px 0 6px;
  color: var(--muted);
  font-size: 13px;
}
@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
