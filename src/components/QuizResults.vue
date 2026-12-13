<template>
  <section>
    <div class="text-center mb-4">
      <div class="text-primary text-uppercase fw-bold small letter-spaced">Journey complete</div>
      <div class="display-1 text-primary lh-1 my-2">{{ overallPercent }}%</div>
      <p class="text-body-secondary">
        {{ correctCount }} correct out of {{ totalQuestions }}.
        {{ overallPassed ? "You passed the overall challenge!" : "Keep exploring Middle-earth and try again." }}
      </p>
    </div>
    <h2 class="h4 mt-4 mb-2">Your results by theme</h2>
    <p class="text-body-secondary">Pass mark: 70% in each topic</p>
    <div class="table-responsive border rounded">
      <table class="table table-hover align-middle mb-0">
        <thead class="table-light small text-uppercase">
          <tr><th>Theme</th><th>Score</th><th>Result</th></tr>
        </thead>
        <tbody>
          <tr v-for="result in themeResults" :key="result.name">
            <td>{{ result.name }}</td>
            <td>{{ result.correct }}/{{ result.total }} ({{ result.percent }}%)</td>
            <td>
              <span class="badge rounded-pill" :class="result.passed ? 'text-bg-success' : 'text-bg-danger'">
                {{ result.passed ? "Pass" : "Needs work" }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="d-grid d-sm-flex flex-wrap gap-2 mt-4">
      <AppButton variant="secondary" @click="emit('toggle-review')">
        {{ reviewVisible ? "Hide review" : "Review missed questions" }}
      </AppButton>
      <AppButton
        variant="secondary"
        :disabled="failedThemes.length === 0"
        @click="emit('retake-failed-themes')"
      >
        {{ failedThemes.length ? `Retake failed themes (${failedThemes.length})` : "All themes passed" }}
      </AppButton>
      <AppButton @click="emit('restart')">Restart quiz</AppButton>
    </div>
    <div v-if="reviewVisible" class="mt-3">
      <p v-if="missedQuestions.length === 0">Perfect score — no missed questions to review.</p>
      <article v-for="(question, index) in missedQuestions" :key="question.prompt" class="border-top py-3">
        <strong>{{ index + 1 }}. {{ question.prompt }}</strong>
        <p class="small text-body-secondary mb-1">Your answer: {{ question.selected }}</p>
        <p class="small text-body-secondary mb-1">Correct answer: {{ question.answer }} — {{ question.explanation }}</p>
      </article>
    </div>
  </section>
</template>

<script setup>
import AppButton from "./AppButton.vue";

defineProps({
  overallPercent: {
    type: Number,
    required: true
  },
  overallPassed: {
    type: Boolean,
    required: true
  },
  correctCount: {
    type: Number,
    required: true
  },
  totalQuestions: {
    type: Number,
    required: true
  },
  themeResults: {
    type: Array,
    required: true
  },
  failedThemes: {
    type: Array,
    required: true
  },
  reviewVisible: {
    type: Boolean,
    default: false
  },
  missedQuestions: {
    type: Array,
    required: true
  }
});

const emit = defineEmits(["toggle-review", "retake-failed-themes", "restart"]);
</script>
