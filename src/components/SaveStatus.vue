<template>
  <p
    v-if="message && message !== savedMessage"
    class="alert alert-danger mb-3"
    role="status"
    aria-live="polite"
  >
    {{ message }}
  </p>
  <div class="toast-container position-fixed bottom-0 end-0 p-3">
    <div
      ref="toastElement"
      class="toast"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div class="toast-header bg-success text-white">
        <strong class="me-auto fw-bold">Quiz</strong>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
      <div class="toast-body fw-bold">{{ savedMessage }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import Toast from "bootstrap/js/dist/toast";

const props = defineProps({
  message: {
    type: String,
    default: ""
  },
  savedMessage: {
    type: String,
    default: "Saved quiz progress"
  },
  toastTrigger: {
    type: Number,
    default: 0
  }
});

const toastElement = ref(null);
let toast;
const savedMessage = computed(() => props.savedMessage);

onMounted(() => {
  toast = new Toast(toastElement.value, {
    autohide: true,
    delay: 3000
  });
});

watch(() => props.toastTrigger, trigger => {
  if (trigger > 0) toast?.show();
});

onBeforeUnmount(() => {
  toast?.dispose();
});
</script>
