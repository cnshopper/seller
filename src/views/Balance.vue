<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';

const { t } = useI18n();
const info = ref({ balance: 0, warn_threshold: 0 });
const methods = ref({ presets_yuan: [500, 1000, 5000], min_yuan: 100, list: [] });
const amountYuan = ref(500);
const mengbaoMethods = ref([]);
const onerwayMethods = ref([]);
const feeConfigs = ref([]);
const records = ref([]);
const recharges = ref([]);
const qr = ref('');
const serial = ref('');
const message = ref('');
const loading = ref(false);
const payModalOpen = ref(false);
const selectedKey = ref('');

const yuan = (fen) => ((Number(fen) || 0) / 100).toFixed(2);

const channelList = computed(() => methods.value?.list || []);

const feeById = computed(() => {
  const map = new Map();
  for (const row of feeConfigs.value) {
    const id = String(row?.id ?? row?.payment_method_id ?? '');
    if (!id) continue;
    map.set(id, row?.config || row);
  }
  return map;
});

const resolveFeeConfig = (option) => {
  const typeId = String(option.typeId || '');
  if (typeId && feeById.value.has(typeId)) {
    return feeById.value.get(typeId);
  }
  // 子渠道无独立费率时，沿用主渠道 49 / 35
  if (option.channel === 'mengbao' && feeById.value.has('49')) {
    return feeById.value.get('49');
  }
  if (option.channel === 'onerway' && feeById.value.has('35')) {
    return feeById.value.get('35');
  }
  if (typeId && feeById.value.has(typeId)) {
    return feeById.value.get(typeId);
  }
  return null;
};

const feeLine = (option) => {
  const config = resolveFeeConfig(option);
  if (!config) return '';
  const rate = Number(config.rate ?? 0);
  const amount = Number(config.amount ?? 0);
  const parts = [`${rate}% ${t('feeIncluded')}`];
  if (amount > 0) {
    parts.push(`+¥${(amount / 100).toFixed(2)}`);
  }
  return parts.join(' ');
};

/** 与 C 端一致：盟宝/Onerway 展开子渠道；其它主渠道单列 */
const payOptions = computed(() => {
  const options = [];
  const parentCodes = new Set(channelList.value.map((row) => row.code));

  for (const row of channelList.value) {
    if (row.code === 'mengbao' || row.code === 'onerway') continue;
    options.push({
      key: `ch:${row.code}`,
      channel: row.code,
      name: row.name,
      icon: '',
      images: [],
      typeId: String(row.type || ''),
      lpmsType: '',
    });
  }

  if (parentCodes.has('mengbao')) {
    for (const row of mengbaoMethods.value) {
      const lpms = String(row.lpmsType || row.code || '');
      if (!lpms) continue;
      // 商家后台暂不支持卡表单，仅展示跳转类子渠道
      if (row.redirect === false) continue;
      options.push({
        key: `mengbao:${lpms}`,
        channel: 'mengbao',
        name: row.name || lpms,
        icon: row.url || row.imageList?.[0] || '',
        images: Array.isArray(row.imageList) ? row.imageList : [],
        typeId: String(row.id ?? ''),
        lpmsType: lpms,
      });
    }
  }

  if (parentCodes.has('onerway')) {
    for (const row of onerwayMethods.value) {
      const lpms = String(row.lpmsType || row.code || '');
      if (!lpms) continue;
      options.push({
        key: `onerway:${lpms}`,
        channel: 'onerway',
        name: row.name || lpms,
        icon: row.url || row.imageList?.[0] || '',
        images: Array.isArray(row.imageList) ? row.imageList : [],
        typeId: String(row.id ?? ''),
        lpmsType: lpms,
      });
    }
  }

  return options;
});

const selectedOption = computed(
  () => payOptions.value.find((row) => row.key === selectedKey.value) || null,
);

const refresh = async () => {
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
  }
  if (settled[2].status === 'fulfilled') {
    records.value = settled[2].value.data?.list || [];
  }
  if (settled[3].status === 'fulfilled') {
    recharges.value = settled[3].value.data?.list || [];
  }
};

const loadPayCatalog = async () => {
  const settled = await Promise.allSettled([
    api.mengbaoPaymentMethods(),
    api.onerwayPaymentMethods(),
    api.serviceFeeConfigs(),
  ]);
  if (settled[0].status === 'fulfilled') {
    const data = settled[0].value.data;
    mengbaoMethods.value = Array.isArray(data) ? data : data?.list || [];
  } else {
    mengbaoMethods.value = [];
  }
  if (settled[1].status === 'fulfilled') {
    const data = settled[1].value.data;
    onerwayMethods.value = Array.isArray(data) ? data : data?.list || [];
  } else {
    onerwayMethods.value = [];
  }
  if (settled[2].status === 'fulfilled') {
    const data = settled[2].value.data;
    feeConfigs.value = Array.isArray(data) ? data : [];
  } else {
    feeConfigs.value = [];
  }
};

onMounted(async () => {
  await refresh();
  await loadPayCatalog();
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

const openPayModal = () => {
  message.value = '';
  if (!amountYuan.value || Number(amountYuan.value) < 100) {
    message.value = t('amountInvalid');
    return;
  }
  if (!payOptions.value.length) {
    message.value = t('noPayMethods');
    return;
  }
  if (!selectedKey.value || !selectedOption.value) {
    selectedKey.value = payOptions.value[0].key;
  }
  payModalOpen.value = true;
};

const closePayModal = () => {
  if (loading.value) return;
  payModalOpen.value = false;
};

const onConfirmPay = async () => {
  const option = selectedOption.value;
  if (!option) {
    message.value = t('selectChannel');
    return;
  }
  loading.value = true;
  message.value = '';
  qr.value = '';
  try {
    const payload = {
      channel: option.channel,
      amount_yuan: String(amountYuan.value),
      return_url: window.location.href,
      platform: 'web',
      source: 'merchant',
      host: window.location.host,
    };
    if (option.lpmsType) {
      payload.lpmsType = option.lpmsType;
    }
    const res = await api.payRecharge(payload);
    payModalOpen.value = false;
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

      <div class="actions">
        <button class="btn" type="button" :disabled="loading" @click="openPayModal">
          {{ t('rechargePay') }}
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

  <div v-if="payModalOpen" class="pay-mask" @click.self="closePayModal">
    <div class="pay-sheet" role="dialog" aria-modal="true" :aria-label="t('selectPaymentMethod')">
      <div class="pay-sheet-head">
        <h3>{{ t('selectPaymentMethod') }}</h3>
        <button class="pay-close" type="button" :disabled="loading" @click="closePayModal">×</button>
      </div>
      <div class="pay-sheet-body">
        <button
          v-for="row in payOptions"
          :key="row.key"
          type="button"
          class="pay-row"
          :class="{ active: selectedKey === row.key }"
          @click="selectedKey = row.key"
        >
          <div class="pay-icon-wrap">
            <img v-if="row.icon" :src="row.icon" :alt="row.name" class="pay-icon" />
            <span v-else class="pay-icon-fallback">{{ row.name.slice(0, 1) }}</span>
          </div>
          <div class="pay-meta">
            <div class="pay-name">{{ row.name }}</div>
            <div v-if="feeLine(row)" class="pay-fee">{{ feeLine(row) }}</div>
            <div v-if="row.images.length" class="pay-brands">
              <img v-for="(img, idx) in row.images.slice(0, 5)" :key="idx" :src="img" alt="" />
            </div>
          </div>
          <span class="pay-radio" :class="{ on: selectedKey === row.key }" />
        </button>
        <p v-if="!payOptions.length" class="muted">{{ t('noPayMethods') }}</p>
      </div>
      <div class="pay-sheet-foot">
        <button class="btn pay-confirm" type="button" :disabled="loading || !selectedOption" @click="onConfirmPay">
          {{ loading ? '...' : t('confirmPay') }}
        </button>
      </div>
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
.pay-mask {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 16px;
}
.pay-sheet {
  width: min(520px, 100%);
  max-height: min(85vh, 720px);
  background: #fff;
  border-radius: 16px 16px 12px 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.2);
}
.pay-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px 12px;
  border-bottom: 1px solid var(--border);
}
.pay-sheet-head h3 {
  margin: 0;
  font-size: 16px;
}
.pay-close {
  border: 0;
  background: transparent;
  font-size: 24px;
  line-height: 1;
  color: var(--muted);
  cursor: pointer;
}
.pay-sheet-body {
  padding: 12px;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pay-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px;
  background: #fff;
  cursor: pointer;
}
.pay-row.active {
  border-color: var(--primary);
  background: #f0fdfa;
}
.pay-icon-wrap {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #f8fafc;
  display: grid;
  place-items: center;
  overflow: hidden;
  flex-shrink: 0;
}
.pay-icon {
  width: 28px;
  height: 28px;
  object-fit: contain;
}
.pay-icon-fallback {
  font-weight: 700;
  color: var(--primary);
}
.pay-meta {
  min-width: 0;
  flex: 1;
}
.pay-name {
  font-size: 14px;
  font-weight: 600;
}
.pay-fee {
  margin-top: 2px;
  font-size: 11px;
  color: #8b8d93;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pay-brands {
  display: flex;
  gap: 4px;
  margin-top: 6px;
  flex-wrap: wrap;
}
.pay-brands img {
  height: 14px;
  width: auto;
  object-fit: contain;
}
.pay-radio {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 2px solid #d1d5db;
  flex-shrink: 0;
}
.pay-radio.on {
  border-color: var(--primary);
  box-shadow: inset 0 0 0 4px var(--primary);
}
.pay-sheet-foot {
  padding: 12px 16px 16px;
  border-top: 1px solid var(--border);
}
.pay-confirm {
  width: 100%;
}
@media (min-width: 720px) {
  .pay-mask {
    align-items: center;
  }
  .pay-sheet {
    border-radius: 16px;
  }
}
@media (max-width: 860px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
