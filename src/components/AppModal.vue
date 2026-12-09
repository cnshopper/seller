<script setup>
defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  wide: { type: Boolean, default: false },
});

const emit = defineEmits(['close']);
</script>

<template>
  <div v-if="open" class="mask" @click.self="emit('close')">
    <div class="dialog" :class="{ wide }" role="dialog" aria-modal="true">
      <header class="dialog-head">
        <h3>{{ title }}</h3>
        <button class="icon-btn" type="button" aria-label="close" @click="emit('close')">×</button>
      </header>
      <div class="dialog-body">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="dialog-foot">
        <slot name="footer" />
      </footer>
    </div>
  </div>
</template>

<style scoped>
.mask {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.dialog {
  width: min(640px, 100%);
  max-height: min(86vh, 860px);
  background: #fff;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
}
.dialog.wide {
  width: min(920px, 100%);
}
.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
}
.dialog-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}
.icon-btn {
  border: 0;
  background: transparent;
  font-size: 22px;
  line-height: 1;
  color: var(--muted);
  cursor: pointer;
}
.dialog-body {
  padding: 16px 18px;
  overflow: auto;
}
.dialog-foot {
  padding: 12px 18px 16px;
  border-top: 1px solid var(--border);
}
</style>
