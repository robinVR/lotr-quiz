<template>
  <button
    class="btn"
    :class="variant === 'secondary' ? 'btn-secondary' : 'btn-primary'"
    :disabled="disabled"
    @click="emit('click', $event)"
  >
    <slot />
  </button>
</template>

<script setup>
defineProps({
  variant: {
    type: String,
    default: "primary"
  },
  disabled: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(["click"]);
</script>
