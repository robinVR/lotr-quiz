<template>
  <div class="shell">
    <header class="masthead">
      <div class="eyebrow">A journey through Middle-earth</div>
      <h1>The Lord of the Rings Quiz</h1>
      <p class="subtitle">A moderate-difficulty challenge</p>
    </header>

    <main>
      <section v-if="phase === 'welcome'" class="intro">
        <h2>Test your knowledge of the legendarium</h2>
        <p>Answer multiple-choice questions across ten themes across 400 questions. You’ll get an explanation after every answer, then see your overall result and a pass/fail score for each topic.</p>
        <div class="pill-row" aria-label="Quiz topics">
          <span v-for="theme in themes" :key="theme" class="pill">{{ theme }}</span>
        </div>
        <p>Topics are marked <strong>Pass</strong> at 70% or higher. Take your time: the full quiz is a long journey.</p>
        <button class="button" :disabled="!quizAvailable" @click="startQuiz()">Begin the quiz</button>
        <button v-if="resumeAvailable" class="button secondary" @click="resumeProgress">Resume saved progress</button>
        <p v-if="!quizAvailable" class="save-status" role="alert">Quiz unavailable: no questions are available.</p>
      </section>

      <p v-if="saveStatus" class="save-status" :class="{ saved: saveStatus === 'Progress saved.' }" role="status" aria-live="polite">
        {{ saveStatus }}
      </p>

      <section v-if="phase === 'quiz'" aria-live="polite">
        <div class="quiz-header">
          <span>Question {{ currentIndex + 1 }} of {{ questions.length }}</span>
          <span class="topic-label">{{ currentQuestion.theme }}</span>
        </div>
        <div
          class="progress-track"
          role="progressbar"
          aria-label="Quiz progress"
          aria-valuemin="0"
          :aria-valuemax="questions.length"
          :aria-valuenow="currentIndex"
        >
          <div class="progress-fill" :style="{ width: `${progressPercent}%` }"></div>
        </div>
        <h2 class="question">{{ currentQuestion.prompt }}</h2>
        <div class="choices">
          <button
            v-for="option in currentOptions"
            :key="option"
            class="choice"
            :class="{
              correct: answered && option === currentQuestion.answer,
              incorrect: answered && option === selectedAnswer && option !== currentQuestion.answer
            }"
            :disabled="answered"
            @click="submitAnswer(option)"
          >
            {{ option }}
          </button>
        </div>
        <div v-if="answered" class="feedback" :class="{ wrong: !isCorrectCurrent }" role="status" aria-live="polite">
          <strong>{{ feedbackHeading }}</strong>
          {{ currentQuestion.explanation }}
        </div>
        <div class="quiz-footer">
          <button class="button secondary" @click="saveProgress()">Save progress</button>
          <button v-if="answered" ref="nextButton" class="button" @click="nextQuestion">
            {{ currentIndex === questions.length - 1 ? "See my results" : "Next question" }}
          </button>
        </div>
      </section>

      <section v-if="phase === 'results'">
        <div class="results-top">
          <div class="eyebrow">Journey complete</div>
          <div class="score">{{ overallPercent }}%</div>
          <p>
            {{ correctCount }} correct out of {{ questions.length }}.
            {{ overallPercent >= passMark ? "You passed the overall challenge!" : "Keep exploring Middle-earth and try again." }}
          </p>
        </div>
        <h2 class="section-title">Your results by theme</h2>
        <p class="subtitle">Pass mark: 70% in each topic</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Theme</th><th>Score</th><th>Result</th></tr>
            </thead>
            <tbody>
              <tr v-for="result in themeResults" :key="result.name">
                <td>{{ result.name }}</td>
                <td>{{ result.correct }}/{{ result.total }} ({{ result.percent }}%)</td>
                <td>
                  <span class="status" :class="result.passed ? 'pass' : 'fail'">
                    {{ result.passed ? "Pass" : "Needs work" }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="result-actions">
          <button class="button secondary" @click="toggleReview">
            {{ reviewVisible ? "Hide review" : "Review missed questions" }}
          </button>
          <button class="button secondary" :disabled="failedThemes.length === 0" @click="retakeFailedThemes">
            {{ failedThemes.length ? `Retake failed themes (${failedThemes.length})` : "All themes passed" }}
          </button>
          <button class="button" @click="startQuiz()">Restart quiz</button>
        </div>
        <div v-if="reviewVisible" class="review-list">
          <p v-if="missedQuestions.length === 0">Perfect score — no missed questions to review.</p>
          <article v-for="(question, index) in missedQuestions" :key="question.prompt" class="review-item">
            <strong>{{ index + 1 }}. {{ question.prompt }}</strong>
            <p>Your answer: {{ question.selected }}</p>
            <p>Correct answer: {{ question.answer }} — {{ question.explanation }}</p>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { questionBank, themes } from "./data/questions.js";

const passMark = 70;
const saveKey = "lotrQuizSavedProgress";
const phase = ref("welcome");
const questions = ref([]);
const currentIndex = ref(0);
const correctCount = ref(0);
const topicScores = ref(emptyThemeScores());
const missedQuestions = ref([]);
const answered = ref(false);
const currentOptions = ref([]);
const selectedAnswer = ref(null);
const saveStatus = ref("");
const resumeAvailable = ref(false);
const reviewVisible = ref(false);
const nextButton = ref(null);
const quizAvailable = questionBank.length > 0;

const currentQuestion = computed(() => questions.value[currentIndex.value]);
const progressPercent = computed(() => questions.value.length
  ? (currentIndex.value / questions.value.length) * 100
  : 0);
const isCorrectCurrent = computed(() => selectedAnswer.value === currentQuestion.value?.answer);
const feedbackHeading = computed(() => isCorrectCurrent.value
  ? "Correct!"
  : `Not quite. The answer is ${currentQuestion.value.answer}.`);
const overallPercent = computed(() => Math.round((correctCount.value / questions.value.length) * 100));
const themeResults = computed(() => Object.entries(topicScores.value)
  .filter(([, score]) => score.total)
  .map(([name, score]) => ({
    name,
    ...score,
    percent: Math.round((score.correct / score.total) * 100),
    passed: (score.correct / score.total) * 100 >= passMark
  })));
const failedThemes = computed(() => themeResults.value
  .filter(result => !result.passed)
  .map(result => result.name));

function emptyThemeScores() {
  return Object.fromEntries(themes.map(theme => [theme, { correct: 0, total: 0 }]));
}

function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function setSaveStatus(message) {
  saveStatus.value = message;
}

function clearSavedProgress() {
  try {
    window.localStorage.removeItem(saveKey);
  } catch (error) {
    setSaveStatus("Could not clear saved progress in this browser.");
    console.error("Could not clear saved quiz progress.", error);
  }
}

function isValidSavedProgress(saved) {
  if (!saved || saved.version !== 1 || !Array.isArray(saved.questions) || !saved.questions.length) return false;
  const savedQuestions = saved.questions.map(prompt => questionBank.find(question => question.prompt === prompt));
  if (savedQuestions.some(question => !question)) return false;
  if (!Number.isInteger(saved.currentIndex) || saved.currentIndex < 0 || saved.currentIndex >= savedQuestions.length) return false;
  if (typeof saved.answered !== "boolean" || !Number.isInteger(saved.correctCount) ||
      saved.correctCount < 0 || saved.correctCount > saved.currentIndex + Number(saved.answered)) return false;
  if (!Array.isArray(saved.currentOptions) || !saved.topicScores || !Array.isArray(saved.missedQuestions)) return false;
  const currentQuestionAtSave = savedQuestions[saved.currentIndex];
  if (saved.currentOptions.length !== 4 || new Set(saved.currentOptions).size !== 4 ||
      saved.currentOptions.some(option => ![currentQuestionAtSave.answer, ...currentQuestionAtSave.wrong].includes(option))) return false;
  if (saved.answered ? !saved.currentOptions.includes(saved.selectedAnswer) : saved.selectedAnswer !== null) return false;
  if (!themes.every(theme => {
    const score = saved.topicScores[theme];
    return score && Number.isInteger(score.correct) && Number.isInteger(score.total) &&
      score.correct >= 0 && score.correct <= score.total &&
      score.total === savedQuestions.filter(question => question.theme === theme).length;
  })) return false;
  return saved.missedQuestions.every(missed =>
    savedQuestions.some(question => question.prompt === missed.prompt) && typeof missed.selected === "string"
  );
}

function readSavedProgress() {
  try {
    const raw = window.localStorage.getItem(saveKey);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!isValidSavedProgress(saved)) {
      setSaveStatus("Saved progress could not be loaded. Start a new quiz to continue.");
      return null;
    }
    return saved;
  } catch (error) {
    setSaveStatus("Could not read saved progress in this browser.");
    console.error("Could not read saved quiz progress.", error);
    return null;
  }
}

function saveProgress({ showStatus = true } = {}) {
  try {
    window.localStorage.setItem(saveKey, JSON.stringify({
      version: 1,
      questions: questions.value.map(question => question.prompt),
      currentIndex: currentIndex.value,
      correctCount: correctCount.value,
      topicScores: topicScores.value,
      missedQuestions: missedQuestions.value.map(({ prompt, selected }) => ({ prompt, selected })),
      answered: answered.value,
      currentOptions: currentOptions.value,
      selectedAnswer: selectedAnswer.value
    }));
    if (showStatus) {
      setSaveStatus("Progress saved.");
    }
  } catch (error) {
    if (showStatus) {
      setSaveStatus("Could not save progress in this browser. Check your browser’s storage settings.");
    }
    console.error("Could not save quiz progress.", error);
  }
}

function saveProgressOnPageHide() {
  if (phase.value === "quiz") saveProgress({ showStatus: false });
}

function startQuiz(questionSet = questionBank) {
  setSaveStatus("");
  if (questionSet === questionBank) clearSavedProgress();
  resumeAvailable.value = false;
  questions.value = shuffle(questionSet);
  currentIndex.value = 0;
  correctCount.value = 0;
  missedQuestions.value = [];
  topicScores.value = emptyThemeScores();
  questions.value.forEach(question => { topicScores.value[question.theme].total++; });
  answered.value = false;
  selectedAnswer.value = null;
  currentOptions.value = shuffle([questions.value[0].answer, ...questions.value[0].wrong]);
  reviewVisible.value = false;
  phase.value = "quiz";
}

function submitAnswer(selected) {
  if (answered.value) return;
  const question = currentQuestion.value;
  const isCorrect = selected === question.answer;
  selectedAnswer.value = selected;
  topicScores.value[question.theme].correct += Number(isCorrect);
  correctCount.value += Number(isCorrect);
  if (!isCorrect) missedQuestions.value.push({ ...question, selected });
  answered.value = true;
  nextTick(() => nextButton.value?.focus());
}

function nextQuestion() {
  if (!answered.value) return;
  if (currentIndex.value === questions.value.length - 1) {
    showResults();
    return;
  }
  currentIndex.value++;
  answered.value = false;
  selectedAnswer.value = null;
  currentOptions.value = shuffle([currentQuestion.value.answer, ...currentQuestion.value.wrong]);
}

function resumeProgress() {
  const saved = readSavedProgress();
  if (!saved) return;
  questions.value = saved.questions.map(prompt => questionBank.find(question => question.prompt === prompt));
  currentIndex.value = saved.currentIndex;
  correctCount.value = saved.correctCount;
  topicScores.value = saved.topicScores;
  missedQuestions.value = saved.missedQuestions.map(missed => ({
    ...questionBank.find(question => question.prompt === missed.prompt),
    selected: missed.selected
  }));
  answered.value = saved.answered;
  selectedAnswer.value = saved.selectedAnswer;
  currentOptions.value = saved.currentOptions;
  resumeAvailable.value = false;
  saveStatus.value = "";
  phase.value = "quiz";
}

function showResults() {
  clearSavedProgress();
  phase.value = "results";
}

function toggleReview() {
  reviewVisible.value = !reviewVisible.value;
}

function retakeFailedThemes() {
  const failedQuestions = questionBank.filter(question => failedThemes.value.includes(question.theme));
  startQuiz(failedQuestions);
}

onMounted(() => {
  resumeAvailable.value = Boolean(readSavedProgress());
  window.addEventListener("pagehide", saveProgressOnPageHide);
});

onBeforeUnmount(() => {
  window.removeEventListener("pagehide", saveProgressOnPageHide);
});
</script>
