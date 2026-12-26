<template>
  <div class="container py-4 realm-page lotr-theme">
    <AppHeader />

    <main class="card shadow-lg p-3 p-md-5">
      <WelcomeScreen
        v-if="phase === 'welcome'"
        :themes="themes"
        :resume-available="resumeAvailable"
        :quiz-available="quizAvailable"
        @start="startQuiz"
        @resume="resumeProgress"
      />

      <SaveStatus :message="saveStatus" :toast-trigger="saveToastTrigger" />

      <QuizQuestion
        v-if="phase === 'quiz'"
        :question="currentQuestion"
        :current-index="currentIndex"
        :total-questions="questions.length"
        :progress-percent="progressPercent"
        :options="currentOptions"
        :answered="answered"
        :selected-answer="selectedAnswer"
        :is-correct="isCorrectCurrent"
        :feedback-heading="feedbackHeading"
        @answer="submitAnswer"
        @save="saveProgress()"
        @next="nextQuestion"
      />

      <QuizResults
        v-if="phase === 'results'"
        :overall-percent="overallPercent"
        :overall-passed="overallPercent >= passMark"
        :correct-count="correctCount"
        :total-questions="questions.length"
        :theme-results="themeResults"
        :failed-themes="failedThemes"
        :review-visible="reviewVisible"
        :missed-questions="missedQuestions"
        @toggle-review="toggleReview"
        @retake-failed-themes="retakeFailedThemes"
        @restart="startQuiz"
      />
    </main>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import AppHeader from "./components/AppHeader.vue";
import QuizQuestion from "./components/QuizQuestion.vue";
import QuizResults from "./components/QuizResults.vue";
import SaveStatus from "./components/SaveStatus.vue";
import WelcomeScreen from "./components/WelcomeScreen.vue";
import { questionBank, themes } from "./data/questions.js";

const passMark = 70;
const saveKey = "lotrQuizSavedProgress";
const phase = ref("welcome");
const quizAvailable = questionBank.length > 0;
const questions = ref([]);
const currentIndex = ref(0);
const correctCount = ref(0);
const topicScores = ref(emptyThemeScores());
const missedQuestions = ref([]);
const answered = ref(false);
const currentOptions = ref([]);
const selectedAnswer = ref(null);
const saveStatus = ref("");
const saveToastTrigger = ref(0);
const resumeAvailable = ref(false);
const reviewVisible = ref(false);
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
      setSaveStatus("Saved quiz progress");
      saveToastTrigger.value++;
    }
  } catch (error) {
    if (showStatus) setSaveStatus("Could not save progress in this browser. Check your browser’s storage settings.");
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
