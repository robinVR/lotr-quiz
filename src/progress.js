export function localProgressKey(saveKey, user) {
  return user ? `${saveKey}:${user.uid}` : saveKey;
}

export function isSavedProgressNewer(candidate, saved) {
  return Number.isFinite(candidate?.savedAt) &&
    (!Number.isFinite(saved?.savedAt) || candidate.savedAt > saved.savedAt);
}

export function isValidSavedProgress(saved, questionBank, themes) {
  if (!saved || saved.version !== 1 || !Array.isArray(saved.questions) || !saved.questions.length) return false;
  if (saved.savedAt !== undefined && (!Number.isFinite(saved.savedAt) || saved.savedAt < 0)) return false;
  const savedQuestions = saved.questions.map(prompt => questionBank.find(question => question.prompt === prompt));
  if (savedQuestions.some(question => !question)) return false;
  if (!Number.isInteger(saved.currentIndex) || saved.currentIndex < 0 || saved.currentIndex >= savedQuestions.length) return false;
  if (typeof saved.answered !== "boolean" || !Number.isInteger(saved.correctCount) ||
      saved.correctCount < 0 || saved.correctCount > saved.currentIndex + Number(saved.answered)) return false;
  if (!Array.isArray(saved.currentOptions) || !saved.topicScores || !Array.isArray(saved.missedQuestions)) return false;
  const currentQuestion = savedQuestions[saved.currentIndex];
  if (saved.currentOptions.length !== 4 || new Set(saved.currentOptions).size !== 4 ||
      saved.currentOptions.some(option => ![currentQuestion.answer, ...currentQuestion.wrong].includes(option))) return false;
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
