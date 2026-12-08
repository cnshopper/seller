<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const info = ref({ balance: 0, warn_threshold: 0 });
const methods = ref({ presets_yuan: [500, 1000, 5000], min_yuan: 100, list: [] });
const amountYuan = ref(500);
const channel = ref('');
const mengbaoMethods = ref([]);
const lpmsType = ref('');
const records = ref([]);
const recharges = ref([]);
const qr = ref('');
const serial = ref('');
const message = ref('');
const loading = ref(false);

const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

const channelList = computed(() => methods.value?.list || []);
const selected = computed(() => channelList.value.find((row) => row.code === channel.value) || null);
const isMengbao = computed(() => channel.value === 'mengbao');

const refresh = async () => {
  // 分开请求：支付方式失败时不能把余额/流水一起打成空白
  const settled = await Promise.allSettled([
    api.balance(),
    api.paymentMethods(),
    api.balanceRecords({ page: 1, page_size: 20 }),
    api.recharges({ page: 1, page_size: 20 }),
  ]);
  if (settled[0].status === 'fulfilled') {
    info.value = settled[0].value.data;
  } else {
    message.value = settled[0].reason?.message || message.value;
  }
  if (settled[1].status === 'fulfilled') {
    methods.value = settled[1].value.data;
    if (!channel.value && channelList.value.length) {
      channel.value = channelList.value[0].code;
    }
  }
  if (settled[2].status === 'fulfilled') {
    records.value = settled[2].value.data?.list || [];
  }
  if (settled[3].status === 'fulfilled') {
    recharges.value = settled[3].value.data?.list || [];
  }
};

onMounted(async () => {
  await refresh();
  try {
    const mb = await api.mengbaoPaymentMethods();
    mengbaoMethods.value = Array.isArray(mb.data) ? mb.data : (mb.data?.list || []);
    if (mengbaoMethods.value.length && !lpmsType.value) {
      lpmsType.value = mengbaoMethods.value[0].lpmsType || mengbaoMethods.value[0].code || '';
    }
  } catch (_) {
    mengbaoMethods.value = [];
  }
});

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

const openPayResult = (res) => {
  serial.value = res.data.serial_no;
  if (res.data.code) {
    qr.value = res.data.code;
    pollPaid(res.data.serial_no);
    return;
  }
  if (res.data.url) {
    window.location.href = res.data.url;
    return;
  }
  const pay = res.data.pay;
  if (typeof pay === 'string' && pay.includes('<form')) {
    const div = document.createElement('div');
    div.innerHTML = pay;
    document.body.appendChild(div);
    div.querySelector('form')?.submit();
    return;
  }
  if (pay?.url || pay?.payUrl || pay?.redirect_url) {
    window.location.href = pay.url || pay.payUrl || pay.redirect_url;
    return;
  }
  if (typeof pay === 'string' && /^https?:\/\//.test(pay)) {
    window.location.href = pay;
    return;
  }
  message.value = typeof pay === 'string' ? pay : JSON.stringify(pay || res.data);
  pollPaid(res.data.serial_no);
};

const onPay = async () => {
  if (!channel.value) {
    message.value = t('selectChannel');
    return;
  }
  loading.value = true;
  message.value = '';
  qr.value = '';
  try {
    const payload = {
      channel: channel.value,
      amount_yuan: String(amountYuan.value),
      return_url: window.location.href,
      platform: 'web',
      source: 'merchant',
      host: window.location.host,
    };
    if (isMengbao.value && lpmsType.value) {
      payload.lpmsType = lpmsType.value;
    }
    const res = await api.payRecharge(payload);
    openPayResult(res);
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

      <label>{{ t('payChannel') }}</label>
      <select v-model="channel" class="input">
        <option disabled value="">{{ t('selectChannel') }}</option>
        <option v-for="row in channelList" :key="row.code" :value="row.code">
          {{ row.name }}
        </option>
      </select>

      <template v-if="isMengbao && mengbaoMethods.length">
        <label>{{ t('mengbaoSub') }}</label>
        <select v-model="lpmsType" class="input">
          <option v-for="row in mengbaoMethods" :key="row.lpmsType || row.code" :value="row.lpmsType || row.code">
            {{ row.name || row.lpmsType || row.code }}
          </option>
        </select>
      </template>

      <div class="actions">
        <button class="btn" :disabled="loading || !channel" @click="onPay">
          {{ selected?.name || t('recharge') }}
        </button>
      </div>
      <p v-if="message" class="muted">{{ message }} {{ serial }}</p>
      <div v-if="qr" class="qr">
        <img :src="qr" alt="pay qrcode" />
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
