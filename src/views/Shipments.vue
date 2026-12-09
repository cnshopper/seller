<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';
import PaginationBar from '../components/PaginationBar.vue';
import ErrorBanner from '../components/ErrorBanner.vue';


const { t } = useI18n();
const list = ref([]);
const keyword = ref('');
const page = ref(1);
const pageSize = 20;
const hasMore = ref(false);
const loading = ref(false);
const message = ref('');

const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

const load = async (resetPage = false) => {
  if (resetPage) page.value = 1;
  loading.value = true;
  message.value = '';
  try {
    const res = await api.shipments({
      page: page.value,
      page_size: pageSize,
      shipment_sn: keyword.value || undefined,
    });
    list.value = res.data?.list || [];
    hasMore.value = !!res.data?.has_more;
  } catch (e) {
    list.value = [];
    hasMore.value = false;
    message.value = e.message;
  } finally {
    loading.value = false;
  }
};

onMounted(() => load(true));

const onPrev = async () => {
  if (page.value <= 1) return;
  page.value -= 1;
  await load(false);
};

const onNext = async () => {
  if (!hasMore.value) return;
  page.value += 1;
  await load(false);
};
</script>

<template>
  <div class="page">
    <div>
      <h1 class="page-title">{{ t('shipments') }}</h1>
      <p class="page-desc">{{ t('readOnly') }}</p>
    </div>

    <div class="card filter-panel">
      <div class="filter-grid">
        <div class="filter-item">
          <label>{{ t('shipmentSn') }}</label>
          <input
            v-model="keyword"
            class="input"
            type="text"
            :placeholder="t('shipmentSn')"
            @keyup.enter="load(true)"
          />
        </div>
      </div>
      <div class="filter-actions">
        <button class="btn" type="button" :disabled="loading" @click="load(true)">{{ t('search') }}</button>
      </div>
      <ErrorBanner :message="message" />
    </div>

    <div class="list-panel">
      <div v-if="!list.length && !loading" class="empty">{{ t('noResult') }}</div>
      <div v-else class="data-cards">
        <div v-for="row in list" :key="row.shipment_sn" class="data-card">
          <div>
            <div class="k">{{ t('shipmentSn') }}</div>
            <div class="v">{{ row.shipment_sn }}</div>
          </div>
          <div class="right">
            <span class="badge">{{ row.status }}</span>
            <div class="amount">¥ {{ yuan(row.freight_amount) }}</div>
          </div>
        </div>
      </div>

      <PaginationBar
        :page="page"
        :has-more="hasMore"
        :loading="loading"
        :total-text="t('pageItems', { n: list.length })"
        @prev="onPrev"
        @next="onNext"
      />
    </div>
  </div>
</template>

<style scoped>
.right {
  text-align: right;
  display: grid;
  gap: 6px;
  justify-items: end;
}
.amount {
  font-weight: 700;
  color: var(--primary);
  font-variant-numeric: tabular-nums;
}
</style>
