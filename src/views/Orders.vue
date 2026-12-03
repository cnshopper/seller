<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const list = ref([]);
const keyword = ref('');
const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

const load = async () => {
  const res = await api.orders({
    page: 1,
    page_size: 20,
    merchant_order_no: keyword.value || undefined,
  });
  list.value = res.data?.list || [];
};
onMounted(load);
</script>

<template>
  <div class="card">
    <p class="warn">{{ t('readOnly') }}</p>
    <div class="bar">
      <input v-model="keyword" class="input" :placeholder="t('orders')" />
      <button class="btn" @click="load">{{ t('search') }}</button>
    </div>
    <table class="table">
      <thead>
        <tr>
          <th>Merchant Order</th>
          <th>Order SN</th>
          <th>{{ t('status') }}</th>
          <th>{{ t('amountYuan') }}</th>
          <th>Created</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in list" :key="row.merchant_order_no">
          <td>
            <router-link :to="`/orders/${encodeURIComponent(row.merchant_order_no)}`">
              {{ row.merchant_order_no }}
            </router-link>
          </td>
          <td>{{ row.order_sn }}</td>
          <td><span class="badge">{{ row.status }}</span></td>
          <td>{{ yuan(row.amount) }}</td>
          <td>{{ row.created_at }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  gap: 8px;
  margin: 12px 0;
}
</style>
