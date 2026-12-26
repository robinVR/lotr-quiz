import assert from "node:assert/strict";
import test from "node:test";
import { isValidSavedProgress, localProgressKey } from "./progress.js";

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

test("keeps local progress separate for signed-in users", () => {
  assert.equal(localProgressKey("quiz-progress", null), "quiz-progress");
  assert.equal(localProgressKey("quiz-progress", { uid: "user-a" }), "quiz-progress:user-a");
  assert.notEqual(
    localProgressKey("quiz-progress", { uid: "user-a" }),
    localProgressKey("quiz-progress", { uid: "user-b" })
  );
});
