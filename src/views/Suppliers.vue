<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';
import PaginationBar from '../components/PaginationBar.vue';
import ErrorBanner from '../components/ErrorBanner.vue';


const { t } = useI18n();
const platform = ref('alibaba');
const keyword = ref('');
const list = ref([]);
const page = ref(1);
const pageSize = 20;
const loading = ref(false);
const message = ref('');
const searched = ref(false);

const pagedList = () => {
  const start = (page.value - 1) * pageSize;
  return list.value.slice(start, start + pageSize);
};

const visible = ref([]);
const hasMore = ref(false);

const syncPage = () => {
  visible.value = pagedList();
  hasMore.value = page.value * pageSize < list.value.length;
};

const onSearch = async () => {
  message.value = '';
  if (!keyword.value.trim()) {
    message.value = t('keywordRequired');
    return;
  }
  loading.value = true;
  searched.value = true;
  page.value = 1;
  try {
    const res = await api.searchSuppliers({
      platform: platform.value,
      keyword: keyword.value.trim(),
    });
    list.value = res.data?.list || [];
    syncPage();
    if (!list.value.length) message.value = t('noResult');
  } catch (e) {
    list.value = [];
    visible.value = [];
    hasMore.value = false;
    message.value = e.message;
  } finally {
    loading.value = false;
  }
};

const onReset = () => {
  keyword.value = '';
  list.value = [];
  visible.value = [];
  page.value = 1;
  hasMore.value = false;
  searched.value = false;
  message.value = '';
};

const onPrev = () => {
  if (page.value <= 1) return;
  page.value -= 1;
  syncPage();
};

const onNext = () => {
  if (!hasMore.value) return;
  page.value += 1;
  syncPage();
};
</script>

<template>
  <div class="page">
    <div>
      <h1 class="page-title">{{ t('suppliers') }}</h1>
      <p class="page-desc">{{ t('suppliersHint') }}</p>
    </div>

    <div class="card filter-panel">
      <div class="filter-grid">
        <div class="filter-item">
          <label>{{ t('platform') }}</label>
          <select v-model="platform" class="input">
            <option value="alibaba">alibaba / 1688</option>
          </select>
        </div>
        <div class="filter-item">
          <label>{{ t('keyword') }}</label>
          <input
            v-model="keyword"
            class="input"
            type="text"
            maxlength="40"
            :placeholder="t('keyword')"
            @keyup.enter="onSearch"
          />
        </div>
      </div>
      <div class="filter-actions">
        <button class="btn" type="button" :disabled="loading" @click="onSearch">{{ t('search') }}</button>
        <button class="btn secondary" type="button" :disabled="loading" @click="onReset">{{ t('reset') }}</button>
      </div>
      <ErrorBanner :message="message" />
    </div>

    <div class="list-panel">
      <div v-if="!searched" class="empty">{{ t('searchFirst') }}</div>
      <div v-else-if="!visible.length && !loading" class="empty">{{ t('noResult') }}</div>
      <div v-else class="data-cards">
        <div v-for="row in visible" :key="row.supplier_id" class="data-card">
          <div>
            <div class="k">supplier_id</div>
            <div class="v">{{ row.supplier_id }}</div>
          </div>
          <div>
            <div class="k">{{ t('name') }}</div>
            <div class="v">{{ row.name || '-' }}</div>
          </div>
        </div>
      </div>

      <PaginationBar
        v-if="searched"
        :page="page"
        :has-more="hasMore"
        :loading="loading"
        :total-text="t('totalItems', { n: list.length })"
        @prev="onPrev"
        @next="onNext"
      />
    </div>
  </div>
</template>
