export type OptionLetter = 'A' | 'B' | 'C' | 'D';

export type LabCategory =
  | 'Lab 1: Characteristics'
  | 'Lab 2: Basic Circuits'
  | 'Lab 3: Nonlinear'
  | 'Simulations & Traps';

export type LabFilter = 'All' | LabCategory;

export type StatusFilter = 'all' | 'unanswered' | 'incorrect' | 'correct' | 'bookmarked';

export interface McqOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export interface McqQuestion {
  id: number;
  lab: LabCategory;
  topic: string;
  question: string;
  options: McqOptions;
  correct: OptionLetter;
  explanation: string;
  trapNote?: string;
  figure?: string;
  figureCaption?: string;
}

export interface MockExamModel {
  id: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  questionIds: number[];
}

export interface PracticeState {
  answers: Record<number, OptionLetter>;
  bookmarks: number[];
  currentIndex: number;
  labFilter: LabFilter;
  statusFilter: StatusFilter;
  searchQuery: string;
  shuffledOrder: number[] | null;
  retryQueueIds: number[] | null;
}

export interface MockExamAttempt {
  examId: string;
  answers: Record<number, OptionLetter>;
  remainingSeconds: number;
  startedAt: number;
  completedAt: number | null;
  score: number | null;
  timeTakenSeconds: number | null;
  currentIndex: number;
}

export interface MockExamHistory {
  activeAttempts: Record<string, MockExamAttempt>;
  bestScores: Record<string, { score: number; total: number; timeTakenSeconds: number; completedAt: number }>;
  lastCompleted: Record<string, MockExamAttempt>;
}

export type AppTab = 'practice' | 'exams' | 'cheatsheet';
