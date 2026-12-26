<template>
  <div class="account-controls d-flex flex-wrap justify-content-center align-items-center gap-2 mb-3">
    <template v-if="user">
      <span class="small text-body-secondary">
        Signed in as <strong>{{ user.displayName || user.email }}</strong>
      </span>
      <button class="btn btn-sm btn-outline-primary" :disabled="busy || locked" @click="emit('sign-out')">
        {{ busy ? "Please wait…" : locked ? "Finish quiz to change account" : "Sign out" }}
      </button>
    </template>
    <template v-else>
      <button
        class="btn btn-sm btn-outline-primary"
        :disabled="!configured || busy || locked"
        @click="emit('sign-in')"
      >
        {{ busy ? "Connecting…" : "Sign in with Google" }}
      </button>
      <span v-if="!configured" class="small text-body-secondary">
        Google sign-in needs Firebase configuration.
      </span>
      <span v-else-if="locked" class="small text-body-secondary">
        Sign-in is available from the home screen.
      </span>
    </template>
  </div>
</template>

<script setup>
defineProps({
  user: {
    type: Object,
    default: null
  },
  configured: {
    type: Boolean,
    default: false
  },
  busy: {
    type: Boolean,
    default: false
  },
  locked: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(["sign-in", "sign-out"]);
</script>
