<script setup>
defineProps({
  message: { type: String, default: '' },
});
</script>

<template>
  <div v-if="message" class="warn error-banner" role="alert">{{ message }}</div>
</template>

<style scoped>
.error-banner {
  margin-top: 4px;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
