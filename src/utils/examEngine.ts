import {
  LabCategory,
  LabFilter,
  McqQuestion,
  MockExamAttempt,
  MockExamModel,
  OptionLetter,
  StatusFilter,
} from '../types/mcq';
import { LAB_CATEGORIES, MCQ_BY_ID } from '../data/mcqs';

export interface PracticeStats {
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
  accuracyPercent: number;
}

export interface LabBreakdownRow {
  lab: LabCategory;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  percent: number;
}

export interface ExamGradingResult {
  score: number;
  total: number;
  percent: number;
  answeredCount: number;
  unansweredCount: number;
  labBreakdown: LabBreakdownRow[];
  weakestLabs: LabCategory[];
}

export function computePracticeStats(
  questions: McqQuestion[],
  answers: Record<number, OptionLetter>
): PracticeStats {
  let answered = 0;
  let correct = 0;
  for (const q of questions) {
    const selected = answers[q.id];
    if (selected) {
      answered += 1;
      if (selected === q.correct) {
        correct += 1;
      }
    }
  }
  const incorrect = answered - correct;
  const accuracyPercent = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  return {
    total: questions.length,
    answered,
    correct,
    incorrect,
    accuracyPercent,
  };
}

export function filterQuestions(
  allQuestions: McqQuestion[],
  options: {
    labFilter: LabFilter;
    statusFilter: StatusFilter;
    searchQuery: string;
    answers: Record<number, OptionLetter>;
    bookmarks: number[];
    shuffledOrder: number[] | null;
    retryQueueIds?: number[] | null;
  }
): McqQuestion[] {
  const {
    labFilter,
    statusFilter,
    searchQuery,
    answers,
    bookmarks,
    shuffledOrder,
    retryQueueIds = null,
  } = options;
  const bookmarkSet = new Set(bookmarks);
  const query = searchQuery.trim().toLowerCase();

  // If user is in a focused "Re-solve Missed" drill, show exactly that snapshotted queue
  if (retryQueueIds && retryQueueIds.length > 0) {
    return retryQueueIds
      .map((id) => MCQ_BY_ID[id])
      .filter((q): q is McqQuestion => Boolean(q));
  }

  let ordered = allQuestions;
  if (shuffledOrder && shuffledOrder.length === allQuestions.length) {
    ordered = shuffledOrder
      .map((id) => MCQ_BY_ID[id])
      .filter((q): q is McqQuestion => Boolean(q));
  }

  return ordered.filter((q) => {
    if (labFilter !== 'All' && q.lab !== labFilter) {
      return false;
    }

    const ans = answers[q.id];
    if (statusFilter === 'unanswered' && ans !== undefined) return false;
    if (statusFilter === 'incorrect' && (ans === undefined || ans === q.correct)) return false;
    if (statusFilter === 'correct' && ans !== q.correct) return false;
    if (statusFilter === 'bookmarked' && !bookmarkSet.has(q.id)) return false;

    if (query.length > 0) {
      const haystack = `${q.id} ${q.topic} ${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function getIncorrectQuestionIds(
  questions: McqQuestion[],
  answers: Record<number, OptionLetter>
): number[] {
  return questions
    .filter((q) => {
      const ans = answers[q.id];
      return ans !== undefined && ans !== q.correct;
    })
    .map((q) => q.id);
}

export function clearAnswersForIds(
  answers: Record<number, OptionLetter>,
  idsToClear: number[]
): Record<number, OptionLetter> {
  const next = { ...answers };
  for (const id of idsToClear) {
    delete next[id];
  }
  return next;
}

export function findNextUnansweredIndex(
  questions: McqQuestion[],
  answers: Record<number, OptionLetter>,
  fromIndex: number
): number {
  if (questions.length === 0) return -1;
  for (let offset = 1; offset <= questions.length; offset++) {
    const idx = (fromIndex + offset) % questions.length;
    if (answers[questions[idx].id] === undefined) {
      return idx;
    }
  }
  return -1;
}

export function shuffleIds(ids: number[], rng: () => number = Math.random): number[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function gradeMockExam(
  exam: MockExamModel,
  answers: Record<number, OptionLetter>
): ExamGradingResult {
  const labStats: Record<LabCategory, { total: number; correct: number; incorrect: number; unanswered: number }> = {
    'Lab 1: Characteristics': { total: 0, correct: 0, incorrect: 0, unanswered: 0 },
    'Lab 2: Basic Circuits': { total: 0, correct: 0, incorrect: 0, unanswered: 0 },
    'Lab 3: Nonlinear': { total: 0, correct: 0, incorrect: 0, unanswered: 0 },
    'Simulations & Traps': { total: 0, correct: 0, incorrect: 0, unanswered: 0 },
  };

  let score = 0;
  let answeredCount = 0;

  for (const id of exam.questionIds) {
    const q = MCQ_BY_ID[id];
    if (!q) continue;
    const bucket = labStats[q.lab];
    bucket.total += 1;
    const selected = answers[id];
    if (!selected) {
      bucket.unanswered += 1;
    } else {
      answeredCount += 1;
      if (selected === q.correct) {
        score += 1;
        bucket.correct += 1;
      } else {
        bucket.incorrect += 1;
      }
    }
  }

  const total = exam.questionIds.length;
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;

  const labBreakdown: LabBreakdownRow[] = LAB_CATEGORIES.map((lab) => {
    const b = labStats[lab];
    return {
      lab,
      total: b.total,
      correct: b.correct,
      incorrect: b.incorrect,
      unanswered: b.unanswered,
      percent: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
    };
  });

  const weakestLabs = labBreakdown
    .filter((row) => row.total > 0 && row.percent < 75)
    .sort((a, b) => a.percent - b.percent)
    .map((row) => row.lab);

  return {
    score,
    total,
    percent,
    answeredCount,
    unansweredCount: total - answeredCount,
    labBreakdown,
    weakestLabs,
  };
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createInitialAttempt(exam: MockExamModel): MockExamAttempt {
  return {
    examId: exam.id,
    answers: {},
    remainingSeconds: exam.durationMinutes * 60,
    startedAt: Date.now(),
    completedAt: null,
    score: null,
    timeTakenSeconds: null,
    currentIndex: 0,
  };
}

export function safeLoadFromStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeSaveToStorage<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}
