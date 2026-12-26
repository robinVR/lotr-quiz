import assert from "node:assert/strict";
import test from "node:test";
import { isValidSavedProgress, localProgressKey } from "./progress.js";

const bank = [{
  prompt: "Question",
  answer: "Correct",
  wrong: ["Wrong one", "Wrong two", "Wrong three"],
  theme: "Lore"
}];
const themes = ["Lore"];
const saved = {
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
  assert.equal(isValidSavedProgress(saved, bank, themes), true);
  assert.equal(isValidSavedProgress({
    ...saved,
    currentOptions: ["Correct", "Wrong one", "Wrong one", "Wrong three"]
  }, bank, themes), false);
});

test("separates local progress keys by signed-in user", () => {
  assert.equal(localProgressKey("quiz-progress", null), "quiz-progress");
  assert.equal(localProgressKey("quiz-progress", { uid: "a" }), "quiz-progress:a");
  assert.notEqual(
    localProgressKey("quiz-progress", { uid: "a" }),
    localProgressKey("quiz-progress", { uid: "b" })
  );
});
