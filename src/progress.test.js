import assert from "node:assert/strict";
import test from "node:test";
import { isSavedProgressNewer, isValidSavedProgress, localProgressKey } from "./progress.js";

const questionBank = [{
  prompt: "Question",
  answer: "Correct",
  wrong: ["Wrong one", "Wrong two", "Wrong three"],
  theme: "Lore"
}];
const themes = ["Lore"];
const savedProgress = {
  version: 1,
  questions: ["Question"],
  currentIndex: 0,
  correctCount: 0,
  topicScores: { Lore: { correct: 0, total: 1 } },
  missedQuestions: [],
  answered: false,
  currentOptions: ["Correct", "Wrong one", "Wrong two", "Wrong three"],
  selectedAnswer: null
};

test("validates quiz progress before resuming", () => {
  assert.equal(isValidSavedProgress(savedProgress, questionBank, themes), true);
  assert.equal(isValidSavedProgress({
    ...savedProgress,
    currentOptions: ["Correct", "Wrong one", "Wrong one", "Wrong three"]
  }, questionBank, themes), false);
});

test("accepts valid save timestamps and rejects invalid ones", () => {
  assert.equal(isValidSavedProgress({ ...savedProgress, savedAt: 123 }, questionBank, themes), true);
  assert.equal(isValidSavedProgress({ ...savedProgress, savedAt: Number.NaN }, questionBank, themes), false);
});

test("prefers a newer device backup over stale cloud progress", () => {
  assert.equal(isSavedProgressNewer({ savedAt: 200 }, { savedAt: 100 }), true);
  assert.equal(isSavedProgressNewer({ savedAt: 100 }, { savedAt: 100 }), false);
  assert.equal(isSavedProgressNewer({ savedAt: 200 }, savedProgress), true);
  assert.equal(isSavedProgressNewer(savedProgress, { savedAt: 100 }), false);
});

test("keeps local progress separate for signed-in users", () => {
  assert.equal(localProgressKey("quiz-progress", null), "quiz-progress");
  assert.equal(localProgressKey("quiz-progress", { uid: "user-a" }), "quiz-progress:user-a");
  assert.notEqual(
    localProgressKey("quiz-progress", { uid: "user-a" }),
    localProgressKey("quiz-progress", { uid: "user-b" })
  );
});
