<template>
  <section aria-live="polite">
    <div class="quiz-header">
      <span>Question {{ currentIndex + 1 }} of {{ totalQuestions }}</span>
      <span class="topic-label">{{ question.theme }}</span>
    </div>
    <div
      class="progress quiz-progress"
      role="progressbar"
      aria-label="Quiz progress"
      aria-valuemin="0"
      :aria-valuemax="totalQuestions"
      :aria-valuenow="currentIndex"
    >
      <div class="progress-bar" :style="{ width: `${progressPercent}%` }"></div>
    </div>
    <h2 class="question">{{ question.prompt }}</h2>
    <div class="choices">
      <button
        v-for="option in options"
        :key="option"
        class="choice"
        :class="{
          correct: answered && option === question.answer,
          incorrect: answered && option === selectedAnswer && option !== question.answer
        }"
        :disabled="answered"
        @click="emit('answer', option)"
      >
        {{ option }}
      </button>
    </div>
    <div v-if="answered" class="feedback" :class="{ wrong: !isCorrect }" role="status" aria-live="polite">
      <strong>{{ feedbackHeading }}</strong>
      {{ question.explanation }}
    </div>
    <div class="quiz-footer">
      <AppButton variant="secondary" @click="emit('save')">Save progress</AppButton>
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
