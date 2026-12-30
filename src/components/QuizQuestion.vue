<template>
  <section aria-live="polite">
    <div class="question-counter d-flex justify-content-between align-items-center gap-3 mb-3 text-body-secondary">
      <span>Question {{ currentIndex + 1 }} of {{ totalQuestions }}</span>
      <span class="topic-badge">{{ question.theme }}</span>
    </div>
    <div
      class="progress mb-4"
      role="progressbar"
      aria-label="Quiz progress"
      aria-valuemin="0"
      :aria-valuemax="totalQuestions"
      :aria-valuenow="currentIndex"
    >
      <div class="progress-bar" :style="{ width: `${progressPercent}%` }"></div>
    </div>
    <h2 class="h3 mb-4">{{ question.prompt }}</h2>
    <div class="d-grid gap-2">
      <button
        v-for="option in options"
        :key="option"
        class="btn answer-option fw-normal text-start w-100"
        :class="{
          'opacity-100': answered,
          'btn-light': !answered || (option !== question.answer && option !== selectedAnswer),
          'answer-correct': answered && option === question.answer,
          'answer-wrong': answered && option === selectedAnswer && option !== question.answer
        }"
        :disabled="answered"
        @click="emit('answer', option)"
      >
        {{ option }}
      </button>
    </div>
    <div v-if="answered" class="alert mt-4" :class="isCorrect ? 'alert-success' : 'alert-danger'" role="status" aria-live="polite">
      <strong class="d-block mb-1">{{ feedbackHeading }}</strong>
      {{ question.explanation }}
    </div>
    <div class="d-grid d-sm-flex justify-content-sm-between gap-2 mt-4">
      <AppButton class="save-progress-button" variant="secondary" @click="emit('save')">
        <svg
          class="me-2"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M3 1.75h8.25L13.5 4v10.25H3z" />
          <path d="M5.25 1.75v3.5h5.5v-3.5M5 14.25v-5h6v5" />
        </svg>
        Save progress
      </AppButton>
      <AppButton v-if="answered" ref="nextButton" @click="emit('next')">
        {{ currentIndex === totalQuestions - 1 ? "See my results" : "Next question" }}
      </AppButton>
    </div>
  </section>
</template>

<script setup>
import { nextTick, ref, watch } from "vue";
import AppButton from "./AppButton.vue";

const props = defineProps({
  question: {
    type: Object,
    required: true
  },
  currentIndex: {
    type: Number,
    required: true
  },
  totalQuestions: {
    type: Number,
    required: true
  },
  progressPercent: {
    type: Number,
    required: true
  },
  options: {
    type: Array,
    required: true
  },
  answered: {
    type: Boolean,
    required: true
  },
  selectedAnswer: {
    type: String,
    default: null
  },
  isCorrect: {
    type: Boolean,
    required: true
  },
  feedbackHeading: {
    type: String,
    required: true
  }
});

const emit = defineEmits(["answer", "save", "next"]);
const nextButton = ref(null);

watch(() => props.answered, async answered => {
  if (!answered) return;
  await nextTick();
  nextButton.value?.$el?.focus();
});
</script>
