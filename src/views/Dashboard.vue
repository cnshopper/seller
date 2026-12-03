<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const data = ref(null);
onMounted(async () => {
  const res = await api.dashboard();
  data.value = res.data;
});
const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);
</script>

<template>
  <div v-if="data" class="grid">
    <div class="card">
      <div class="muted">{{ t('balance') }}</div>
      <div class="big">¥ {{ yuan(data.balance) }}</div>
      <div v-if="data.below_threshold" class="warn q-mt">{{ t('belowWarn') }}</div>
      <router-link class="btn link" to="/balance">{{ t('recharge') }}</router-link>
    </div>
    <div class="card">
      <div class="muted">{{ t('orders') }}</div>
      <div class="big">{{ data.today_orders }}</div>
      <p class="muted">{{ t('readOnly') }}</p>
    </div>
    <div class="card wide">
      <h3>{{ t('orders') }}</h3>
      <table class="table">
        <thead>
          <tr>
            <th>NO</th>
            <th>{{ t('status') }}</th>
            <th>{{ t('amountYuan') }}</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in data.recent_orders || []" :key="row.merchant_order_no">
            <td>
              <router-link :to="`/orders/${encodeURIComponent(row.merchant_order_no)}`">
                {{ row.merchant_order_no }}
              </router-link>
            </td>
            <td><span class="badge">{{ row.status }}</span></td>
            <td>{{ yuan(row.amount) }}</td>
            <td>{{ row.updated_at }}</td>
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
.big {
  font-size: 32px;
  font-weight: 700;
  margin: 8px 0 12px;
}
.link {
  display: inline-block;
  margin-top: 8px;
}
.q-mt {
  margin-top: 8px;
}
@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
