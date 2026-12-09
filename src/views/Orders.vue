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
    const res = await api.orders({
      page: page.value,
      page_size: pageSize,
      merchant_order_no: keyword.value || undefined,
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
      <h1 class="page-title">{{ t('orders') }}</h1>
      <p class="page-desc">{{ t('readOnly') }}</p>
    </div>

    <div class="card filter-panel">
      <div class="filter-grid">
        <div class="filter-item">
          <label>{{ t('merchantOrderNo') }}</label>
          <input
            v-model="keyword"
            class="input"
            type="text"
            :placeholder="t('merchantOrderNo')"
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
        <div v-for="row in list" :key="row.merchant_order_no" class="data-card order-card">
          <div>
            <div class="k">{{ t('merchantOrderNo') }}</div>
            <div class="v">
              <router-link :to="`/orders/${encodeURIComponent(row.merchant_order_no)}`">
                {{ row.merchant_order_no }}
              </router-link>
            </div>
            <div class="k" style="margin-top: 8px">Order SN</div>
            <div class="muted">{{ row.order_sn }}</div>
          </div>
          <div class="right">
            <span class="badge">{{ row.status }}</span>
            <div class="amount">¥ {{ yuan(row.amount) }}</div>
            <div class="muted">{{ row.created_at }}</div>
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
.order-card .right {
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
