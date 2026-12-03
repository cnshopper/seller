<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const list = ref([]);
const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);
onMounted(async () => {
  const res = await api.shipments({ page: 1, page_size: 20 });
  list.value = res.data?.list || [];
});
</script>

<template>
  <div class="card">
    <p class="warn">{{ t('readOnly') }}</p>
    <table class="table">
      <thead>
        <tr>
          <th>Shipment</th>
          <th>{{ t('status') }}</th>
          <th>Freight</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in list" :key="row.shipment_sn">
          <td>{{ row.shipment_sn }}</td>
          <td><span class="badge">{{ row.status }}</span></td>
          <td>{{ yuan(row.freight_amount) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
