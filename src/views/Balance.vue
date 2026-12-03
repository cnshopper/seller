<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const info = ref({ balance: 0, warn_threshold: 0 });
const methods = ref({ presets_yuan: [500, 1000, 5000], min_yuan: 100, list: [] });
const amountYuan = ref(500);
const records = ref([]);
const recharges = ref([]);
const qr = ref('');
const serial = ref('');
const message = ref('');
const loading = ref(false);

const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

const refresh = async () => {
  const [b, m, r, c] = await Promise.all([
    api.balance(),
    api.paymentMethods(),
    api.balanceRecords({ page: 1, page_size: 20 }),
    api.recharges({ page: 1, page_size: 20 }),
  ]);
  info.value = b.data;
  methods.value = m.data;
  records.value = r.data?.list || [];
  recharges.value = c.data?.list || [];
};

onMounted(refresh);

const pollPaid = async (sn) => {
  for (let i = 0; i < 40; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const res = await api.showRecharge(sn);
    if (res.data?.status === 'paid') {
      message.value = t('paid');
      qr.value = '';
      await refresh();
      return;
    }
  }
};

const onWechat = async () => {
  loading.value = true;
  message.value = '';
  try {
    const res = await api.wechatRecharge({ amount_yuan: String(amountYuan.value) });
    qr.value = res.data.code;
    serial.value = res.data.serial_no;
    pollPaid(res.data.serial_no);
  } catch (e) {
    message.value = e.message;
  } finally {
    loading.value = false;
  }
};

const onAlipay = async () => {
  loading.value = true;
  message.value = '';
  try {
    const res = await api.alipayRecharge({
      amount_yuan: String(amountYuan.value),
      return_url: window.location.href,
      platform: 'web',
    });
    serial.value = res.data.serial_no;
    const pay = res.data.pay;
    if (typeof pay === 'string' && pay.includes('<form')) {
      const div = document.createElement('div');
      div.innerHTML = pay;
      document.body.appendChild(div);
      const form = div.querySelector('form');
      form?.submit();
    } else {
      message.value = JSON.stringify(pay);
    }
  } catch (e) {
    message.value = e.message;
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="grid">
    <div class="card">
      <div class="muted">{{ t('balance') }}</div>
      <div class="big">¥ {{ yuan(info.balance) }}</div>
      <div v-if="info.balance < info.warn_threshold" class="warn">{{ t('belowWarn') }}</div>
    </div>

    <div class="card">
      <h3>{{ t('recharge') }}</h3>
      <p class="muted">{{ t('minAmount') }} · CNY</p>
      <div class="presets">
        <button
          v-for="n in methods.presets_yuan"
          :key="n"
          class="btn secondary"
          type="button"
          @click="amountYuan = n"
        >
          {{ n }}
        </button>
      </div>
      <label>{{ t('amountYuan') }}</label>
      <input v-model.number="amountYuan" class="input" type="number" min="100" step="0.01" />
      <div class="actions">
        <button class="btn" :disabled="loading" @click="onWechat">{{ t('payWechat') }}</button>
        <button class="btn secondary" :disabled="loading" @click="onAlipay">{{ t('payAlipay') }}</button>
      </div>
      <p v-if="message" class="muted">{{ message }} {{ serial }}</p>
      <div v-if="qr" class="qr">
        <img :src="qr" alt="wechat qrcode" />
      </div>
    </div>

    <div class="card wide">
      <h3>{{ t('records') }}</h3>
      <table class="table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Type</th>
            <th>Dir</th>
            <th>{{ t('amountYuan') }}</th>
            <th>After</th>
            <th>Biz</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in records" :key="row.id">
            <td>{{ row.created_at }}</td>
            <td>{{ row.type }}</td>
            <td>{{ row.direction }}</td>
            <td>{{ yuan(row.amount) }}</td>
            <td>{{ yuan(row.balance_after) }}</td>
            <td>{{ row.biz_sn }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card wide">
      <h3>{{ t('recharge') }}</h3>
      <table class="table">
        <thead>
          <tr>
            <th>SN</th>
            <th>{{ t('amountYuan') }}</th>
            <th>{{ t('status') }}</th>
            <th>Paid At</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in recharges" :key="row.serial_no">
            <td>{{ row.serial_no }}</td>
            <td>{{ yuan(row.amount) }}</td>
            <td>{{ row.status }}</td>
            <td>{{ row.paid_at || '-' }}</td>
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
  margin: 8px 0;
}
.presets {
  display: flex;
  gap: 8px;
  margin: 8px 0 12px;
}
.actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
.qr img {
  width: 220px;
  margin-top: 12px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 8px;
}
@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
