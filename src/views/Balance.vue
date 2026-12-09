<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import * as api from '../api/seller';
import PaginationBar from '../components/PaginationBar.vue';
import ErrorBanner from '../components/ErrorBanner.vue';


const { t } = useI18n();
const info = ref({ balance: 0, warn_threshold: 0 });
const methods = ref({ presets_yuan: [500, 1000, 5000], min_yuan: 100, list: [] });
const amountYuan = ref(500);
const mengbaoMethods = ref([]);
const onerwayMethods = ref([]);
const feeConfigs = ref([]);
const records = ref([]);
const recharges = ref([]);
const recordsPage = ref(1);
const rechargesPage = ref(1);
const recordsHasMore = ref(false);
const rechargesHasMore = ref(false);
const recordsLoading = ref(false);
const rechargesLoading = ref(false);
const qr = ref('');
const serial = ref('');
const message = ref('');
const loading = ref(false);
const payModalOpen = ref(false);
const selectedKey = ref('');
const pageSize = 20;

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
  if (typeId && feeById.value.has(typeId)) return feeById.value.get(typeId);
  if (option.channel === 'mengbao' && feeById.value.has('49')) return feeById.value.get('49');
  if (option.channel === 'onerway' && feeById.value.has('35')) return feeById.value.get('35');
  return null;
};

const feeLine = (option) => {
  const config = resolveFeeConfig(option);
  if (!config) return '';
  const rate = Number(config.rate ?? 0);
  const amount = Number(config.amount ?? 0);
  const parts = [`${rate}% ${t('feeIncluded')}`];
  if (amount > 0) parts.push(`+¥${(amount / 100).toFixed(2)}`);
  return parts.join(' ');
};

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
      if (!lpms || row.redirect === false) continue;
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

const loadBalance = async () => {
  const settled = await Promise.allSettled([api.balance(), api.paymentMethods()]);
  if (settled[0].status === 'fulfilled') info.value = settled[0].value.data;
  else message.value = settled[0].reason?.message || message.value;
  if (settled[1].status === 'fulfilled') methods.value = settled[1].value.data;
};

const loadRecords = async (reset = false) => {
  if (reset) recordsPage.value = 1;
  recordsLoading.value = true;
  try {
    const res = await api.balanceRecords({ page: recordsPage.value, page_size: pageSize });
    records.value = res.data?.list || [];
    recordsHasMore.value = !!res.data?.has_more;
  } catch (e) {
    records.value = [];
    recordsHasMore.value = false;
    message.value = e.message;
  } finally {
    recordsLoading.value = false;
  }
};

const loadRecharges = async (reset = false) => {
  if (reset) rechargesPage.value = 1;
  rechargesLoading.value = true;
  try {
    const res = await api.recharges({ page: rechargesPage.value, page_size: pageSize });
    recharges.value = res.data?.list || [];
    rechargesHasMore.value = !!res.data?.has_more;
  } catch (e) {
    recharges.value = [];
    rechargesHasMore.value = false;
    message.value = e.message;
  } finally {
    rechargesLoading.value = false;
  }
};

const loadPayCatalog = async () => {
  const settled = await Promise.allSettled([
    api.mengbaoPaymentMethods(),
    api.onerwayPaymentMethods(),
    api.serviceFeeConfigs(),
  ]);
  const mb = settled[0].status === 'fulfilled' ? settled[0].value.data : [];
  const ow = settled[1].status === 'fulfilled' ? settled[1].value.data : [];
  const fee = settled[2].status === 'fulfilled' ? settled[2].value.data : [];
  mengbaoMethods.value = Array.isArray(mb) ? mb : mb?.list || [];
  onerwayMethods.value = Array.isArray(ow) ? ow : ow?.list || [];
  feeConfigs.value = Array.isArray(fee) ? fee : [];
};

const refresh = async () => {
  await Promise.all([loadBalance(), loadRecords(true), loadRecharges(true)]);
};

const onRecordsPrev = async () => {
  if (recordsPage.value <= 1) return;
  recordsPage.value -= 1;
  await loadRecords(false);
};
const onRecordsNext = async () => {
  if (!recordsHasMore.value) return;
  recordsPage.value += 1;
  await loadRecords(false);
};
const onRechargesPrev = async () => {
  if (rechargesPage.value <= 1) return;
  rechargesPage.value -= 1;
  await loadRecharges(false);
};
const onRechargesNext = async () => {
  if (!rechargesHasMore.value) return;
  rechargesPage.value += 1;
  await loadRecharges(false);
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
    if (option.lpmsType) payload.lpmsType = option.lpmsType;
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
  <div class="page">
    <div>
      <h1 class="page-title">{{ t('balance') }}</h1>
    </div>

    <div class="top-grid">
      <div class="card bal-card">
        <div class="muted">{{ t('balance') }}</div>
        <div class="big">¥ {{ yuan(info.balance) }}</div>
        <div v-if="info.balance < info.warn_threshold" class="warn">{{ t('belowWarn') }}</div>
      </div>

      <div class="card filter-panel">
        <h3 class="section-title">{{ t('recharge') }}</h3>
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
        <div class="filter-grid">
          <div class="filter-item">
            <label>{{ t('amountYuan') }}</label>
            <input v-model.number="amountYuan" class="input" type="number" min="100" step="0.01" />
          </div>
        </div>
        <div class="filter-actions">
          <button class="btn" type="button" :disabled="loading" @click="openPayModal">
            {{ t('rechargePay') }}
          </button>
        </div>
        <ErrorBanner :message="message ? `${message}${serial ? ' ' + serial : ''}` : ''" />
        <div v-if="qr" class="qr">
          <img :src="qr" alt="pay qrcode" />
        </div>
      </div>
    </div>

    <div class="card list-panel">
      <h3 class="section-title">{{ t('records') }}</h3>
      <div v-if="!records.length && !recordsLoading" class="empty">{{ t('noResult') }}</div>
      <div v-else class="data-cards">
        <div v-for="row in records" :key="row.id" class="data-card">
          <div>
            <div class="k">{{ row.created_at }}</div>
            <div class="v">{{ row.type }} · {{ row.direction }}</div>
            <div class="muted">{{ row.biz_sn }}</div>
          </div>
          <div class="right">
            <div class="amount">¥ {{ yuan(row.amount) }}</div>
            <div class="muted">{{ yuan(row.balance_after) }}</div>
          </div>
        </div>
      </div>
      <PaginationBar
        :page="recordsPage"
        :has-more="recordsHasMore"
        :loading="recordsLoading"
        :total-text="t('pageItems', { n: records.length })"
        @prev="onRecordsPrev"
        @next="onRecordsNext"
      />
    </div>

    <div class="card list-panel">
      <h3 class="section-title">{{ t('rechargeRecords') }}</h3>
      <div v-if="!recharges.length && !rechargesLoading" class="empty">{{ t('noResult') }}</div>
      <div v-else class="data-cards">
        <div v-for="row in recharges" :key="row.serial_no" class="data-card">
          <div>
            <div class="k">SN</div>
            <div class="v">{{ row.serial_no }}</div>
            <div class="muted">{{ row.paid_at || '-' }}</div>
          </div>
          <div class="right">
            <span class="badge">{{ row.status }}</span>
            <div class="amount">¥ {{ yuan(row.amount) }}</div>
          </div>
        </div>
      </div>
      <PaginationBar
        :page="rechargesPage"
        :has-more="rechargesHasMore"
        :loading="rechargesLoading"
        :total-text="t('pageItems', { n: recharges.length })"
        @prev="onRechargesPrev"
        @next="onRechargesNext"
      />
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
  </div>
</template>

<style scoped>
.top-grid {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 14px;
}
.section-title {
  margin: 0 0 8px;
  font-size: 15px;
}
.big {
  font-size: 32px;
  font-weight: 700;
  margin: 8px 0;
  font-variant-numeric: tabular-nums;
}
.presets {
  display: flex;
  gap: 8px;
  margin: 8px 0 12px;
}
.right {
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
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.pay-sheet {
  width: min(520px, 100%);
  max-height: min(85vh, 720px);
  background: #fff;
  border-radius: 16px;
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
  color: #64748b;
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
@media (max-width: 860px) {
  .top-grid {
    grid-template-columns: 1fr;
  }
}
</style>
