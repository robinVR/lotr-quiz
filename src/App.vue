<template>
  <div class="container pb-2 realm-page lotr-theme">
    <AppHeader />
    <AccountControls
      :user="authUser"
      :configured="firebaseConfigured"
      :busy="accountBusy"
      :locked="phase === 'quiz'"
      @sign-in="signIn"
      @sign-out="signOut"
    />

    <main class="card shadow-lg p-1 p-md-4">
      <WelcomeScreen
        v-if="phase === 'welcome'"
        :themes="themes"
        :resume-available="resumeAvailable"
        :quiz-available="quizAvailable"
        :can-import-local-progress="canImportLocalProgress"
        :actions-disabled="accountBusy"
        @start="startQuiz"
        @resume="resumeProgress"
        @import-local-progress="importLocalProgress"
      />

      <SaveStatus
        :message="saveStatus"
        :saved-message="progressSavedMessage"
        :toast-trigger="saveToastTrigger"
      />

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
import AccountControls from "./components/AccountControls.vue";
import AppHeader from "./components/AppHeader.vue";
import QuizQuestion from "./components/QuizQuestion.vue";
import QuizResults from "./components/QuizResults.vue";
import SaveStatus from "./components/SaveStatus.vue";
import WelcomeScreen from "./components/WelcomeScreen.vue";
import { questionBank, themes } from "./data/questions.js";
import {
  deleteCloudProgress,
  firebaseConfigured,
  loadCloudProgress,
  observeAuthState,
  saveCloudProgress,
  saveCloudProgressIfMissing,
  signInWithGoogle,
  signOutUser
} from "./firebase.js";
import { isSavedProgressNewer, isValidSavedProgress, localProgressKey } from "./progress.js";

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
const canImportLocalProgress = ref(false);
const authUser = ref(null);
const authLoading = ref(firebaseConfigured);
const authActionBusy = ref(false);
const authInitialized = ref(false);
const accountBusy = computed(() => authLoading.value || authActionBusy.value);
const progressSavedMessage = computed(() => authUser.value
  ? "Saved to your Google account"
  : "Saved on this device");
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
let unsubscribeAuth;
let authChangeId = 0;
let cloudOperationQueue = Promise.resolve();

function emptyThemeScores() {
  return Object.fromEntries(themes.map(theme => [theme, { correct: 0, total: 0 }]));
}

function activeProgressKey(user = authUser.value) {
  return localProgressKey(saveKey, user);
}

function enqueueCloudOperation(operation) {
  const queuedOperation = cloudOperationQueue.then(operation);
  cloudOperationQueue = queuedOperation.then(() => undefined, () => undefined);
  return queuedOperation;
}

function resetActiveQuiz() {
  phase.value = "welcome";
  questions.value = [];
  currentIndex.value = 0;
  correctCount.value = 0;
  topicScores.value = emptyThemeScores();
  missedQuestions.value = [];
  answered.value = false;
  currentOptions.value = [];
  selectedAnswer.value = null;
  reviewVisible.value = false;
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
  const user = authUser.value;
  try {
    window.localStorage.removeItem(activeProgressKey(user));
  } catch (error) {
    setSaveStatus("Could not clear saved progress in this browser.");
    console.error("Could not clear saved quiz progress.", error);
  }
  if (user) {
    void enqueueCloudOperation(() => deleteCloudProgress(user)).catch(error => {
      setSaveStatus("Could not clear saved progress from your Google account.");
      console.error("Could not clear cloud quiz progress.", error);
    });
  }
}

function readSavedProgress(user = authUser.value) {
  try {
    const raw = window.localStorage.getItem(activeProgressKey(user));
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!isValidSavedProgress(saved, questionBank, themes)) {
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

function cacheSavedProgress(saved, user) {
  try {
    window.localStorage.setItem(activeProgressKey(user), JSON.stringify(saved));
    return true;
  } catch (error) {
    setSaveStatus("Could not save a device backup. Check your browser’s storage settings.");
    console.error("Could not save quiz progress locally.", error);
    return false;
  }
}

async function saveProgress({ showStatus = true, cloud = true } = {}) {
  const user = authUser.value;
  const saved = {
    version: 1,
    savedAt: Date.now(),
    questions: questions.value.map(question => question.prompt),
    currentIndex: currentIndex.value,
    correctCount: correctCount.value,
    topicScores: topicScores.value,
    missedQuestions: missedQuestions.value.map(({ prompt, selected }) => ({ prompt, selected })),
    answered: answered.value,
    currentOptions: currentOptions.value,
    selectedAnswer: selectedAnswer.value
  };
  const localSaved = cacheSavedProgress(saved, user);

  if (user && cloud) {
    try {
      await enqueueCloudOperation(() => saveCloudProgress(user, saved));
    } catch (error) {
      setSaveStatus(localSaved
        ? "Progress is saved on this device, but could not sync to your Google account."
        : "Could not save progress on this device or sync it to your Google account.");
      console.error("Could not sync quiz progress to Firebase.", error);
      return;
    }
  }

  if (showStatus && (localSaved || user && cloud)) {
    setSaveStatus(progressSavedMessage.value);
    saveToastTrigger.value++;
  } else if (showStatus && !localSaved) {
    setSaveStatus("Could not save progress in this browser. Check your browser’s storage settings.");
  }
}

function saveProgressOnPageHide() {
  if (phase.value === "quiz") void saveProgress({ showStatus: false, cloud: false });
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
  void saveProgress({ showStatus: false });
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
  void saveProgress({ showStatus: false });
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
  void saveProgress({ showStatus: false });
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

async function refreshAccountProgress(user) {
  const requestId = ++authChangeId;
  const previousUserId = authUser.value?.uid ?? null;
  const nextUserId = user?.uid ?? null;
  if (authInitialized.value && previousUserId !== nextUserId) resetActiveQuiz();
  authUser.value = user;
  authInitialized.value = true;
  canImportLocalProgress.value = false;
  saveStatus.value = "";

  if (!user) {
    authLoading.value = false;
    resumeAvailable.value = Boolean(readSavedProgress(null));
    return;
  }

  authLoading.value = true;
  try {
    await cloudOperationQueue;
    const cloudSaved = await loadCloudProgress(user);
    if (requestId !== authChangeId) return;

    if (cloudSaved !== null) {
      if (!isValidSavedProgress(cloudSaved, questionBank, themes)) {
        throw new Error("The progress saved to this Google account is invalid.");
      }
      const localSaved = readSavedProgress(user);
      if (localSaved && isSavedProgressNewer(localSaved, cloudSaved)) {
        await enqueueCloudOperation(() => saveCloudProgress(user, localSaved));
        if (requestId !== authChangeId) return;
        cacheSavedProgress(localSaved, user);
      } else {
        cacheSavedProgress(cloudSaved, user);
      }
      resumeAvailable.value = true;
      return;
    }

    const accountSaved = readSavedProgress(user);
    if (accountSaved) {
      const saved = await enqueueCloudOperation(() => saveCloudProgressIfMissing(user, accountSaved));
      if (requestId !== authChangeId) return;
      if (!isValidSavedProgress(saved, questionBank, themes)) {
        throw new Error("The progress saved to this device is invalid.");
      }
      cacheSavedProgress(saved, user);
      resumeAvailable.value = true;
      return;
    }

    resumeAvailable.value = false;
    canImportLocalProgress.value = Boolean(readSavedProgress(null));
  } catch (error) {
    if (requestId !== authChangeId) return;
    setSaveStatus("Could not load progress from your Google account. Check your connection and try again.");
    resumeAvailable.value = Boolean(readSavedProgress(user));
    console.error("Could not load saved quiz progress from Firebase.", error);
  } finally {
    if (requestId === authChangeId) authLoading.value = false;
  }
}

async function importLocalProgress() {
  const user = authUser.value;
  const localSaved = readSavedProgress(null);
  if (!user || !localSaved || !canImportLocalProgress.value) return;

  authActionBusy.value = true;
  try {
    const saved = await enqueueCloudOperation(() => saveCloudProgressIfMissing(user, localSaved));
    if (!isValidSavedProgress(saved, questionBank, themes)) {
      throw new Error("The progress saved to your Google account is invalid.");
    }
    cacheSavedProgress(saved, user);
    resumeAvailable.value = true;
    canImportLocalProgress.value = false;
    setSaveStatus(progressSavedMessage.value);
    saveToastTrigger.value++;
  } catch (error) {
    setSaveStatus("Could not save this device’s progress to your Google account.");
    console.error("Could not import local quiz progress to Firebase.", error);
  } finally {
    authActionBusy.value = false;
  }
}

async function signIn() {
  authActionBusy.value = true;
  try {
    await signInWithGoogle();
  } catch (error) {
    setSaveStatus("Google sign-in failed. Check Firebase Authentication and authorized domains.");
    console.error("Could not sign in with Google.", error);
  } finally {
    authActionBusy.value = false;
  }
}

async function signOut() {
  authActionBusy.value = true;
  try {
    await cloudOperationQueue;
    await signOutUser();
  } catch (error) {
    setSaveStatus("Could not sign out of your Google account.");
    console.error("Could not sign out of Firebase.", error);
  } finally {
    authActionBusy.value = false;
  }
}

onMounted(() => {
  resumeAvailable.value = Boolean(readSavedProgress(null));
  if (firebaseConfigured) {
    unsubscribeAuth = observeAuthState(
      user => { void refreshAccountProgress(user); },
      error => {
        authInitialized.value = true;
        authLoading.value = false;
        setSaveStatus("Could not check your Google sign-in status.");
        console.error("Could not observe Firebase authentication state.", error);
      }
    );
  } else {
    authLoading.value = false;
  }
  window.addEventListener("pagehide", saveProgressOnPageHide);
});

onBeforeUnmount(() => {
  unsubscribeAuth?.();
  window.removeEventListener("pagehide", saveProgressOnPageHide);
});
</script>
