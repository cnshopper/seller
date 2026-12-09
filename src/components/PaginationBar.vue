<script setup>
defineProps({
  page: { type: Number, required: true },
  hasMore: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  totalText: { type: String, default: '' },
});

const emit = defineEmits(['prev', 'next']);
</script>

<template>
  <footer class="pager">
    <div class="pager-meta">{{ totalText }}</div>
    <div class="pager-actions">
      <button class="btn secondary" type="button" :disabled="loading || page <= 1" @click="emit('prev')">
        ‹
      </button>
      <span class="pager-page">{{ page }}</span>
      <button class="btn secondary" type="button" :disabled="loading || !hasMore" @click="emit('next')">
        ›
      </button>
    </div>
  </footer>
</template>

<style scoped>
.pager {
  position: sticky;
  bottom: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 -8px 24px rgba(15, 23, 42, 0.06);
  backdrop-filter: blur(8px);
}
.pager-meta {
  color: var(--muted);
  font-size: 13px;
}
.pager-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pager-page {
  min-width: 36px;
  text-align: center;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
