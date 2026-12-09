<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';
import PaginationBar from '../components/PaginationBar.vue';
import AppModal from '../components/AppModal.vue';
import ErrorBanner from '../components/ErrorBanner.vue';


const { t } = useI18n();

const platform = ref('alibaba');
const keyword = ref('');
const priceStart = ref('');
const priceEnd = ref('');
const sort = ref('_bid2');
const filters = ref([]);
const page = ref(1);
const pageSize = 20;
const list = ref([]);
const hasMore = ref(false);
const loading = ref(false);
const message = ref('');
const searched = ref(false);

const detailOpen = ref(false);
const detail = ref(null);
const detailLoading = ref(false);

const sortOptions = computed(() => [
  { value: '_bid2', label: t('sortPriceAsc') },
  { value: 'bid2', label: t('sortPriceDesc') },
  { value: '_sale', label: t('sortSaleAsc') },
  { value: '_sale2', label: t('sortSaleDesc') },
]);

const filterOptions = computed(() => [
  { value: 'isQqyx', label: t('filterQqyx') },
  { value: '1688Selection', label: t('filter1688Selection') },
  { value: 'certifiedFactory', label: t('filterCertifiedFactory') },
  { value: 'new7', label: t('filterNew7') },
  { value: 'new30', label: t('filterNew30') },
  { value: 'noReason7DReturn', label: t('filterNoReason7D') },
  { value: 'shipInToday', label: t('filterShipToday') },
  { value: 'shipIn24Hours', label: t('filterShip24h') },
  { value: 'shipIn48Hours', label: t('filterShip48h') },
]);

const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

const toggleFilter = (value) => {
  const set = new Set(filters.value);
  if (set.has(value)) set.delete(value);
  else set.add(value);
  filters.value = [...set];
};

const buildPayload = () => {
  const payload = {
    platform: platform.value,
    keyword: keyword.value.trim(),
    page: page.value,
    page_size: pageSize,
  };
  if (sort.value) payload.sort = sort.value;
  if (priceStart.value !== '' && priceStart.value != null) payload.priceStart = String(priceStart.value);
  if (priceEnd.value !== '' && priceEnd.value != null) payload.priceEnd = String(priceEnd.value);
  if (filters.value.length) payload.filter = [...filters.value];
  return payload;
};

const onSearch = async (resetPage = true) => {
  message.value = '';
  if (!keyword.value.trim()) {
    message.value = t('keywordRequired');
    return;
  }
  if (resetPage) page.value = 1;
  loading.value = true;
  searched.value = true;
  try {
    const res = await api.searchProducts(buildPayload());
    list.value = res.data?.list || [];
    hasMore.value = !!res.data?.has_more;
    if (!list.value.length) message.value = t('noResult');
  } catch (e) {
    list.value = [];
    hasMore.value = false;
    message.value = e.message;
  } finally {
    loading.value = false;
  }
};

const onPrev = async () => {
  if (page.value <= 1) return;
  page.value -= 1;
  await onSearch(false);
};

const onNext = async () => {
  if (!hasMore.value) return;
  page.value += 1;
  await onSearch(false);
};

const onReset = () => {
  platform.value = 'alibaba';
  keyword.value = '';
  priceStart.value = '';
  priceEnd.value = '';
  sort.value = '_bid2';
  filters.value = [];
  page.value = 1;
  list.value = [];
  hasMore.value = false;
  searched.value = false;
  message.value = '';
};

const openDetail = async (itemId) => {
  detailOpen.value = true;
  detail.value = null;
  detailLoading.value = true;
  try {
    const res = await api.productDetail({
      platform: platform.value,
      item_id: itemId,
    });
    detail.value = res.data;
  } catch (e) {
    message.value = e.message;
    detailOpen.value = false;
  } finally {
    detailLoading.value = false;
  }
};
</script>

<template>
  <div class="page">
    <div>
      <h1 class="page-title">{{ t('products') }}</h1>
      <p class="page-desc">{{ t('productsHint') }}</p>
    </div>

    <div class="card filter-panel">
      <div class="filter-grid">
        <div class="filter-item">
          <label>{{ t('platform') }}</label>
          <select v-model="platform" class="input">
            <option value="alibaba">alibaba / 1688</option>
            <option value="taobao">taobao</option>
            <option value="weidian">weidian</option>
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
            @keyup.enter="onSearch(true)"
          />
        </div>
        <div class="filter-item">
          <label>{{ t('priceStart') }}</label>
          <input v-model="priceStart" class="input" type="number" min="0" step="0.01" :placeholder="t('priceStart')" />
        </div>
        <div class="filter-item">
          <label>{{ t('priceEnd') }}</label>
          <input v-model="priceEnd" class="input" type="number" min="0" step="0.01" :placeholder="t('priceEnd')" />
        </div>
        <div class="filter-item">
          <label>{{ t('sort') }}</label>
          <select v-model="sort" class="input">
            <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
          </select>
        </div>
      </div>

      <div>
        <div class="muted" style="font-size: 12px; font-weight: 600; margin-bottom: 8px">{{ t('filters') }}</div>
        <div class="filter-chips">
          <button
            v-for="opt in filterOptions"
            :key="opt.value"
            type="button"
            class="chip"
            :class="{ on: filters.includes(opt.value) }"
            @click="toggleFilter(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <div class="filter-actions">
        <button class="btn" type="button" :disabled="loading" @click="onSearch(true)">{{ t('search') }}</button>
        <button class="btn secondary" type="button" :disabled="loading" @click="onReset">{{ t('reset') }}</button>
      </div>
      <ErrorBanner :message="message" />
    </div>

    <div class="list-panel">
      <div v-if="!searched" class="empty">{{ t('searchFirst') }}</div>
      <div v-else-if="!list.length && !loading" class="empty">{{ t('noResult') }}</div>
      <div v-else class="product-grid">
        <article v-for="row in list" :key="row.item_id" class="product-card">
          <div class="cover">
            <img v-if="row.image" :src="row.image" :alt="row.title" />
          </div>
          <div class="body">
            <div class="title" :title="row.title">{{ row.title || row.item_id }}</div>
            <div v-if="row.shop_name" class="shop">{{ row.shop_name }}</div>
            <div class="foot">
              <div class="price">¥ {{ yuan(row.price) }}</div>
              <button class="btn secondary" type="button" :disabled="detailLoading" @click="openDetail(row.item_id)">
                {{ t('detail') }}
              </button>
            </div>
          </div>
        </article>
      </div>

      <PaginationBar
        v-if="searched"
        :page="page"
        :has-more="hasMore"
        :loading="loading"
        :total-text="t('pageItems', { n: list.length })"
        @prev="onPrev"
        @next="onNext"
      />
    </div>

    <AppModal :open="detailOpen" :title="t('detail')" wide @close="detailOpen = false">
      <div v-if="detailLoading" class="muted">...</div>
      <div v-else-if="detail" class="detail">
        <div class="detail-hero">
          <img v-if="detail.images?.[0]" :src="detail.images[0]" :alt="detail.title" class="detail-cover" />
          <div>
            <h4>{{ detail.title }}</h4>
            <p v-if="detail.shop_name" class="muted">{{ detail.shop_name }}</p>
            <p class="muted">ID: {{ detail.item_id }} · {{ detail.platform }}</p>
            <a v-if="detail.platform_url" :href="detail.platform_url" target="_blank" rel="noopener">{{ t('openSource') }}</a>
          </div>
        </div>
        <div v-if="detail.images?.length > 1" class="detail-thumbs">
          <img v-for="(img, idx) in detail.images.slice(0, 8)" :key="idx" :src="img" alt="" />
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>sku_id</th>
              <th>{{ t('spec') }}</th>
              <th>{{ t('settlePrice') }}</th>
              <th>{{ t('available') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="sku in detail.skus || []" :key="sku.sku_id">
              <td>{{ sku.sku_id }}</td>
              <td>{{ sku.spec || '-' }}</td>
              <td>¥ {{ yuan(sku.settle_price) }}</td>
              <td>{{ sku.available ? 'Y' : 'N' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </AppModal>
  </div>
</template>

<style scoped>
.detail-hero {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 16px;
  margin-bottom: 16px;
}
.detail-cover {
  width: 160px;
  height: 160px;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: #f8fafc;
}
.detail h4 {
  margin: 0 0 8px;
  font-size: 16px;
}
.detail-thumbs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.detail-thumbs img {
  width: 56px;
  height: 56px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border);
}
@media (max-width: 640px) {
  .detail-hero {
    grid-template-columns: 1fr;
  }
}
</style>
