<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const route = useRoute();
const data = ref(null);
const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

onMounted(async () => {
  const res = await api.showOrder(route.params.no);
  data.value = res.data;
});
</script>

<template>
  <div v-if="data" class="card">
    <p class="warn">{{ t('readOnly') }}</p>
    <h2>{{ data.merchant_order_no }}</h2>
    <p>SN: {{ data.order_sn }} · <span class="badge">{{ data.status }}</span></p>
    <p>{{ t('amountYuan') }}: {{ yuan(data.amount) }}</p>
    <table class="table">
      <thead>
        <tr>
          <th>Item</th>
          <th>SKU</th>
          <th>Qty</th>
          <th>Price</th>
          <th>Line</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(item, idx) in data.items || []" :key="idx">
          <td>{{ item.item_id }}</td>
          <td>{{ item.sku_id }}</td>
          <td>{{ item.quantity }}</td>
          <td>{{ yuan(item.settle_price) }}</td>
          <td>{{ yuan(item.line_amount) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
