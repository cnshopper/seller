<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const platform = ref('alibaba');
const keyword = ref('');
const page = ref(1);
const list = ref([]);
const hasMore = ref(false);
const loading = ref(false);
const message = ref('');
const detail = ref(null);
const detailLoading = ref(false);

const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

const onSearch = async () => {
  message.value = '';
  detail.value = null;
  if (!keyword.value.trim()) {
    message.value = t('keywordRequired');
    return;
  }
  loading.value = true;
  try {
    const res = await api.searchProducts({
      platform: platform.value,
      keyword: keyword.value.trim(),
      page: page.value,
      page_size: 20,
    });
    list.value = res.data?.list || [];
    hasMore.value = !!res.data?.has_more;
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

const onDetail = async (itemId) => {
  message.value = '';
  detailLoading.value = true;
  detail.value = null;
  try {
    const res = await api.productDetail({
      platform: platform.value,
      item_id: itemId,
    });
    detail.value = res.data;
  } catch (e) {
    message.value = e.message;
  } finally {
    detailLoading.value = false;
  }
};
</script>

<template>
  <div class="grid">
    <div class="card">
      <h3>{{ t('products') }}</h3>
      <p class="muted">{{ t('productsHint') }}</p>
      <label>{{ t('platform') }}</label>
      <select v-model="platform" class="input">
        <option value="alibaba">alibaba / 1688</option>
        <option value="taobao">taobao</option>
        <option value="weidian">weidian</option>
      </select>
      <label>{{ t('keyword') }}</label>
      <input v-model="keyword" class="input" type="text" maxlength="40" @keyup.enter="onSearch" />
      <label>{{ t('page') }}</label>
      <input v-model.number="page" class="input" type="number" min="1" />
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
            <th>item_id</th>
            <th>{{ t('title') }}</th>
            <th>{{ t('shop') }}</th>
            <th>{{ t('price') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.item_id">
            <td>{{ row.item_id }}</td>
            <td>
              <div class="title-cell">
                <img v-if="row.image" :src="row.image" alt="" class="thumb" />
                <span>{{ row.title }}</span>
              </div>
            </td>
            <td>{{ row.shop_name || '-' }}</td>
            <td>{{ yuan(row.price) }}</td>
            <td>
              <button class="btn secondary" :disabled="detailLoading" @click="onDetail(row.item_id)">
                {{ t('detail') }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="hasMore" class="muted">has_more=true</p>
    </div>

    <div v-if="detail" class="card wide">
      <h3>{{ t('detail') }} · {{ detail.item_id }}</h3>
      <p>{{ detail.title }}</p>
      <p class="muted">{{ detail.shop_name }} · {{ detail.platform }}</p>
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
            <td>{{ yuan(sku.settle_price) }}</td>
            <td>{{ sku.available ? 'Y' : 'N' }}</td>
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
.title-cell {
  display: flex;
  gap: 8px;
  align-items: center;
}
.thumb {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: #fff;
}
@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
