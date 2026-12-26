<template>
  <section class="text-center mx-auto">
    <h2>Test your knowledge of the legendarium</h2>
    <p class="fs-5">
      Answer 400 moderate-difficulty multiple-choice questions. You’ll get an explanation after every answer, then
      see your overall result and a pass/fail score for each topic.
    </p>
    <div class="d-flex flex-wrap justify-content-center gap-2 my-4" aria-label="Quiz topics">
      <span v-for="theme in themes" :key="theme" class="badge rounded-pill bg-light text-dark border fw-normal">
        {{ theme }}
      </span>
    </div>
    <p>Topics are marked <strong>Pass</strong> at 70% or higher. Take your time: the full quiz is a long journey.</p>
    <AppButton class="mt-2 me-2" :disabled="!quizAvailable || actionsDisabled" @click="emit('start')">Begin the quiz</AppButton>
    <AppButton v-if="resumeAvailable" class="mt-2" variant="secondary" :disabled="actionsDisabled" @click="emit('resume')">
      Resume saved progress
    </AppButton>
    <AppButton
      v-if="canImportLocalProgress"
      class="mt-2"
      variant="secondary"
      :disabled="actionsDisabled"
      @click="emit('import-local-progress')"
    >
      Save this device’s progress to your account
    </AppButton>
    <p v-if="!quizAvailable" class="alert alert-danger mt-3" role="alert">Quiz unavailable: no questions are available.</p>
  </section>
</template>

<script setup>
import AppButton from "./AppButton.vue";

defineProps({
  themes: {
    type: Array,
    required: true
  },
  resumeAvailable: {
    type: Boolean,
    default: false
  },
  quizAvailable: {
    type: Boolean,
    default: false
  },
  canImportLocalProgress: {
    type: Boolean,
    default: false
  },
  actionsDisabled: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(["start", "resume", "import-local-progress"]);
</script>
