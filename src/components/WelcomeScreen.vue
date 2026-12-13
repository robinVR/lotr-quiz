<template>
  <section class="intro">
    <h2>Test your knowledge of the legendarium</h2>
    <p>
      Answer 400 multiple-choice questions across ten themes. You’ll get an explanation after every answer, then see
      your overall result and a pass/fail score for each topic.
    </p>
    <div class="pill-row" aria-label="Quiz topics">
      <span v-for="theme in themes" :key="theme" class="pill">{{ theme }}</span>
    </div>
    <p>Topics are marked <strong>Pass</strong> at 70% or higher. Take your time: the full quiz is a long journey.</p>
    <AppButton :disabled="!quizAvailable" @click="emit('start')">Begin the quiz</AppButton>
    <AppButton v-if="resumeAvailable" variant="secondary" @click="emit('resume')">
      Resume saved progress
    </AppButton>
    <p v-if="!quizAvailable" class="save-status" role="alert">Quiz unavailable: no questions are available.</p>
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
  }
});

const emit = defineEmits(["start", "resume"]);
</script>
