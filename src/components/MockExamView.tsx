import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { MockExamAttempt, MockExamHistory, MockExamModel, OptionLetter } from '../types/mcq';
import { MOCK_EXAMS } from '../data/mockExams';
import { MCQ_BY_ID } from '../data/mcqs';
import { createInitialAttempt, formatTimer, gradeMockExam } from '../utils/examEngine';
import { MathText } from './MathText';
import { ConfirmModal } from './ConfirmModal';
import { FigurePreview } from './FigurePreview';

interface MockExamViewProps {
  history: MockExamHistory;
  onUpdateHistory: (updater: (prev: MockExamHistory) => MockExamHistory) => void;
}

const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D'];

export const MockExamView: React.FC<MockExamViewProps> = ({ history, onUpdateHistory }) => {
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [reviewExamId, setReviewExamId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [hideTimer, setHideTimer] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed'>('all');
  const [expandedTakeaways, setExpandedTakeaways] = useState<Record<number, boolean>>({});

  const activeExam: MockExamModel | null = useMemo(
    () => MOCK_EXAMS.find((m) => m.id === activeExamId) ?? null,
    [activeExamId]
  );

  const activeAttempt: MockExamAttempt | null = activeExamId
    ? history.activeAttempts[activeExamId] ?? null
    : null;

  const reviewExam: MockExamModel | null = useMemo(
    () => MOCK_EXAMS.find((m) => m.id === reviewExamId) ?? null,
    [reviewExamId]
  );

  const reviewAttempt: MockExamAttempt | null = reviewExamId
    ? history.lastCompleted[reviewExamId] ?? null
    : null;

  // Submit helper (used by manual submit and timer expiry)
  const finalizeExam = (exam: MockExamModel, attempt: MockExamAttempt) => {
    const graded = gradeMockExam(exam, attempt.answers);
    const totalSeconds = exam.durationMinutes * 60;
    const timeTakenSeconds = Math.max(1, totalSeconds - attempt.remainingSeconds);
    const completedAt = Date.now();

    const completedAttempt: MockExamAttempt = {
      ...attempt,
      completedAt,
      score: graded.score,
      timeTakenSeconds,
    };

    onUpdateHistory((prev) => {
      const nextActive = { ...prev.activeAttempts };
      delete nextActive[exam.id];

      const existingBest = prev.bestScores[exam.id];
      const nextBest = { ...prev.bestScores };
      if (
        !existingBest ||
        graded.score > existingBest.score ||
        (graded.score === existingBest.score && timeTakenSeconds < existingBest.timeTakenSeconds)
      ) {
        nextBest[exam.id] = {
          score: graded.score,
          total: graded.total,
          timeTakenSeconds,
          completedAt,
        };
      }

      return {
        activeAttempts: nextActive,
        bestScores: nextBest,
        lastCompleted: {
          ...prev.lastCompleted,
          [exam.id]: completedAttempt,
        },
      };
    });

    setConfirmSubmitOpen(false);
    setActiveExamId(null);
    setReviewExamId(exam.id);
    setReviewFilter('all');
    setExpandedTakeaways({});
    setIsPaused(false);
  };

  // Live countdown timer during active exam
  useEffect(() => {
    if (!activeExam || !activeAttempt || isPaused) return;

    if (activeAttempt.remainingSeconds <= 0) {
      finalizeExam(activeExam, activeAttempt);
      return;
    }

    const timer = window.setInterval(() => {
      onUpdateHistory((prev) => {
        const current = prev.activeAttempts[activeExam.id];
        if (!current) return prev;
        const nextRemaining = Math.max(0, current.remainingSeconds - 1);
        return {
          ...prev,
          activeAttempts: {
            ...prev.activeAttempts,
            [activeExam.id]: {
              ...current,
              remainingSeconds: nextRemaining,
            },
          },
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam?.id, isPaused, activeAttempt?.remainingSeconds === 0]);

  const handleStartOrResume = (exam: MockExamModel, forceFresh = false) => {
    onUpdateHistory((prev) => {
      const existing = prev.activeAttempts[exam.id];
      if (existing && !forceFresh) {
        return prev;
      }
      return {
        ...prev,
        activeAttempts: {
          ...prev.activeAttempts,
          [exam.id]: createInitialAttempt(exam),
        },
      };
    });
    setReviewExamId(null);
    setActiveExamId(exam.id);
    setIsPaused(false);
  };

  const handleSelectExamAnswer = (questionId: number, letter: OptionLetter) => {
    if (!activeExam || isPaused) return;
    onUpdateHistory((prev) => {
      const current = prev.activeAttempts[activeExam.id];
      if (!current) return prev;
      return {
        ...prev,
        activeAttempts: {
          ...prev.activeAttempts,
          [activeExam.id]: {
            ...current,
            answers: {
              ...current.answers,
              [questionId]: letter,
            },
          },
        },
      };
    });
  };

  const handleExamJump = (index: number) => {
    if (!activeExam) return;
    onUpdateHistory((prev) => {
      const current = prev.activeAttempts[activeExam.id];
      if (!current) return prev;
      return {
        ...prev,
        activeAttempts: {
          ...prev.activeAttempts,
          [activeExam.id]: {
            ...current,
            currentIndex: Math.min(Math.max(0, index), activeExam.questionIds.length - 1),
          },
        },
      };
    });
  };

  // =========================================================================
  // VIEW 1: ACTIVE EXAM MODE (Zero-scroll mobile-first)
  // =========================================================================
  if (activeExam && activeAttempt) {
    const qIds = activeExam.questionIds;
    const safeIdx = Math.min(Math.max(0, activeAttempt.currentIndex), qIds.length - 1);
    const currentQ = MCQ_BY_ID[qIds[safeIdx]];
    const answeredCount = qIds.filter((id) => Boolean(activeAttempt.answers[id])).length;
    const unansweredCount = qIds.length - answeredCount;
    const selectedLetter = currentQ ? activeAttempt.answers[currentQ.id] : undefined;
    const lowTime = activeAttempt.remainingSeconds <= 120;

    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col px-3 sm:px-6 pt-2 pb-2">
        {/* Compact Exam Top Control Strip */}
        <div className="flex items-center justify-between gap-2 pb-2">
          <button
            type="button"
            onClick={() => {
              setIsPaused(true);
              setActiveExamId(null);
            }}
            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[#E6E2D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:text-[#1E293B] hover:border-[#CBD5E1] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lobby</span>
          </button>

          {/* Timer Group */}
          <div className="flex items-center gap-1.5">
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums ${
                lowTime && !hideTimer
                  ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#E11D48]'
                  : 'border-[#E6E2D8] bg-white text-[#1E293B]'
              }`}
              aria-live="off"
            >
              <Clock className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
              <span>{hideTimer ? '--:--' : formatTimer(activeAttempt.remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Resume exam timer' : 'Pause exam timer'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2D8] bg-white text-[#475569] hover:text-[#1E293B] transition-colors"
            >
              {isPaused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => setHideTimer((h) => !h)}
              aria-label={hideTimer ? 'Show timer' : 'Hide timer'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2D8] bg-white text-[#475569] hover:text-[#1E293B] transition-colors"
            >
              {hideTimer ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            aria-label="Submit Exam"
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sm:hidden">Submit</span>
            <span className="hidden sm:inline">Submit Exam</span>
          </button>
        </div>

        {/* Compact Numbered Question Navigator (1-20) */}
        <div
          className="grid grid-cols-10 sm:grid-cols-20 gap-1 pb-2"
          aria-label="Exam question navigator"
        >
          {qIds.map((qId, idx) => {
            const isCurrent = idx === safeIdx;
            const isAnswered = Boolean(activeAttempt.answers[qId]);
            return (
              <button
                key={qId}
                type="button"
                onClick={() => handleExamJump(idx)}
                aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ', unanswered'}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`h-7 sm:h-7 rounded-md font-mono text-[11px] font-medium tabular-nums transition-colors border ${
                  isCurrent
                    ? 'border-[#0F766E] bg-[#0F766E] text-white font-semibold'
                    : isAnswered
                    ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                    : 'border-[#E6E2D8] bg-white text-[#475569] hover:bg-[#FAF8F5]'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Paused Overlay or Question Card */}
        {isPaused ? (
          <div className="rounded-xl border border-[#E6E2D8] bg-white p-8 text-center shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
            <h2 className="text-base font-semibold text-[#1E293B]">Exam Timer Paused</h2>
            <p className="mt-1.5 text-sm text-[#475569] tabular-nums">
              {answeredCount} of {qIds.length} answered · {formatTimer(activeAttempt.remainingSeconds)} remaining
            </p>
            <button
              type="button"
              onClick={() => setIsPaused(false)}
              className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] transition-colors"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Resume Exam</span>
            </button>
          </div>
        ) : (
          currentQ && (
            <article className="rounded-xl border border-[#E6E2D8] bg-white p-3.5 sm:p-6 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#475569] mb-2">
                <div className="flex items-center gap-1.5 min-w-0 truncate">
                  <span className="font-semibold text-[#0F766E]">{activeExam.title}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{currentQ.lab}</span>
                </div>
                <span className="font-mono text-[11px] text-[#64748B] shrink-0 tabular-nums">
                  Q{safeIdx + 1}/20
                </span>
              </div>

              <h1 className="text-[14.5px] sm:text-[17px] font-medium leading-snug sm:leading-relaxed text-[#1E293B] mb-2.5 sm:mb-3.5">
                <MathText text={currentQ.question} />
              </h1>

              {currentQ.figure && (
                <FigurePreview src={currentQ.figure} caption={currentQ.figureCaption} />
              )}

              <div className="space-y-2 sm:space-y-2.5" role="radiogroup" aria-label={`Exam Question ${safeIdx + 1}`}>
                {OPTION_LETTERS.map((letter) => {
                  const isSelected = selectedLetter === letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => handleSelectExamAnswer(currentQ.id, letter)}
                      aria-checked={isSelected}
                      role="radio"
                      className={`w-full min-h-[44px] flex items-start gap-2.5 sm:gap-3 rounded-lg border px-3 py-2.5 sm:px-3.5 sm:py-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                        isSelected
                          ? 'border-[#0F766E] bg-[#F0FDFA] text-[#134E4A]'
                          : 'border-[#E6E2D8] bg-white text-[#1E293B] hover:border-[#0F766E]/60 hover:bg-[#F0FDFA]/50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold ${
                          isSelected
                            ? 'border-[#0F766E] bg-[#0F766E] text-white'
                            : 'border-[#E6E2D8] bg-[#FAF8F5] text-[#475569]'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="flex-1 text-[13.5px] sm:text-[14.5px] leading-snug">
                        <MathText text={currentQ.options[letter]} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          )
        )}

        {/* Prev / Next Footer Controls */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={safeIdx === 0 || isPaused}
            onClick={() => handleExamJump(safeIdx - 1)}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-white px-4 py-2 text-sm font-medium text-[#1E293B] hover:border-[#0F766E] hover:bg-[#F0FDFA] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <span className="font-mono text-xs text-[#475569] tabular-nums">
            {answeredCount}/{qIds.length} answered
          </span>

          {safeIdx < qIds.length - 1 ? (
            <button
              type="button"
              disabled={isPaused}
              onClick={() => handleExamJump(safeIdx + 1)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-5 py-2 text-sm font-medium text-white hover:bg-[#115E59] disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isPaused}
              onClick={() => setConfirmSubmitOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <span>Finish</span>
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <ConfirmModal
          open={confirmSubmitOpen}
          title={unansweredCount > 0 ? 'Submit with unanswered questions?' : 'Submit Mock Exam?'}
          message={
            unansweredCount > 0
              ? `You still have ${unansweredCount} unanswered ${unansweredCount === 1 ? 'question' : 'questions'} out of ${qIds.length}. Unanswered questions are scored as incorrect. Do you want to submit now?`
              : `All ${qIds.length} questions are answered. Submit now to see your score, weak-topic breakdown, and full answer explanations?`
          }
          confirmLabel="Submit Exam"
          cancelLabel="Keep Reviewing"
          variant={unansweredCount > 0 ? 'danger' : 'default'}
          onConfirm={() => finalizeExam(activeExam, activeAttempt)}
          onCancel={() => setConfirmSubmitOpen(false)}
        />
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: RESULTS & REVIEW DASHBOARD
  // =========================================================================
  if (reviewExam && reviewAttempt) {
    const graded = gradeMockExam(reviewExam, reviewAttempt.answers);
    const timeTaken = reviewAttempt.timeTakenSeconds ?? 0;

    const reviewItems = reviewExam.questionIds
      .map((id, idx) => ({
        index: idx + 1,
        question: MCQ_BY_ID[id],
        selected: reviewAttempt.answers[id],
      }))
      .filter((item) => {
        if (!item.question) return false;
        if (reviewFilter === 'missed') {
          return item.selected !== item.question.correct;
        }
        return true;
      });

    return (
      <div className="mx-auto w-full max-w-4xl px-3 sm:px-6 py-4 space-y-5">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setReviewExamId(null)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-white px-3.5 py-2 text-sm font-medium text-[#1E293B] hover:border-[#0F766E] hover:bg-[#F0FDFA] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Exam Lobby</span>
          </button>

          <button
            type="button"
            onClick={() => handleStartOrResume(reviewExam, true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white hover:bg-[#115E59] transition-colors"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Retake {reviewExam.title.replace('Mock Exam — ', '')}</span>
          </button>
        </div>

        {/* Score & Weak-Topic Breakdown Card */}
        <section className="rounded-xl border border-[#E6E2D8] bg-white p-4 sm:p-6 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E6E2D8] pb-4">
            <div>
              <p className="text-xs font-medium text-[#0F766E]">{reviewExam.title} · Results</p>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold text-[#1E293B] tabular-nums">
                Score: {graded.score} / {graded.total}{' '}
                <span className="text-base font-semibold text-[#475569]">({graded.percent}%)</span>
              </h1>
            </div>

            <div className="flex items-center gap-5 text-sm">
              <div>
                <div className="text-xs text-[#475569]">Time Taken</div>
                <div className="font-mono font-semibold text-[#1E293B] tabular-nums">
                  {formatTimer(timeTaken)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Correct</div>
                <div className="font-mono font-semibold text-[#059669] tabular-nums">
                  {graded.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#475569]">Missed / Skipped</div>
                <div className="font-mono font-semibold text-[#E11D48] tabular-nums">
                  {graded.total - graded.score}
                </div>
              </div>
            </div>
          </div>

          {/* Weak-Topic Breakdown by Lab */}
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-[#1E293B]">Performance Breakdown by Lab</h2>
              {graded.weakestLabs.length > 0 ? (
                <span className="text-xs text-[#92400E] font-medium">
                  Focus areas (&lt;75%): {graded.weakestLabs.length}
                </span>
              ) : (
                <span className="text-xs text-[#059669] font-medium">Strong across all labs</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {graded.labBreakdown.map((row) => {
                const isWeak = row.percent < 75;
                return (
                  <div
                    key={row.lab}
                    className="rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-[#1E293B] truncate">{row.lab}</span>
                      <span
                        className={`font-mono font-semibold tabular-nums shrink-0 ${
                          isWeak ? 'text-[#E11D48]' : 'text-[#059669]'
                        }`}
                      >
                        {row.correct}/{row.total} ({row.percent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E2D8]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isWeak ? 'bg-[#F59E0B]' : 'bg-[#059669]'
                        }`}
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Review Filter Controls */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1E293B]">Full Answer Review</h2>
          <div className="inline-flex rounded-lg border border-[#E6E2D8] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                reviewFilter === 'all'
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#475569] hover:text-[#1E293B]'
              }`}
            >
              All ({graded.total})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter('missed')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                reviewFilter === 'missed'
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#475569] hover:text-[#1E293B]'
              }`}
            >
              Incorrect &amp; Skipped ({graded.total - graded.score})
            </button>
          </div>
        </div>

        {/* Review Question List */}
        {reviewItems.length === 0 ? (
          <div className="rounded-xl border border-[#E6E2D8] bg-white p-6 text-center text-sm text-[#059669] font-medium">
            Perfect score — zero incorrect or skipped questions on this model.
          </div>
        ) : (
          <div className="space-y-3">
            {reviewItems.map(({ index, question, selected }) => {
              const isCorrect = selected === question.correct;
              const showTakeaway = !isCorrect || Boolean(expandedTakeaways[question.id]);

              return (
                <article
                  key={question.id}
                  className="rounded-xl border border-[#E6E2D8] bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(30,41,59,0.04)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569] mb-2">
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="font-mono font-semibold text-[#1E293B]">Q{index}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#0F766E] font-medium">{question.lab}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{question.topic}</span>
                    </div>
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#059669] shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Correct</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#E11D48] shrink-0">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{selected ? `Wrong (${selected})` : 'Unanswered'}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-sm sm:text-[15px] font-medium text-[#1E293B] leading-snug mb-2.5">
                    <MathText text={question.question} />
                  </p>

                  {question.figure && (
                    <FigurePreview
                      src={question.figure}
                      caption={question.figureCaption}
                      compact
                    />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {OPTION_LETTERS.map((letter) => {
                      const isCorrectOpt = letter === question.correct;
                      const isPicked = letter === selected;

                      let cls = 'border-[#E6E2D8] bg-[#FAF8F5]/50 text-[#475569]';
                      if (isCorrectOpt) {
                        cls = 'border-[#059669] bg-[#ECFDF5] text-[#064E3B] font-medium';
                      } else if (isPicked) {
                        cls = 'border-[#E11D48] bg-[#FFF1F2] text-[#881337]';
                      }

                      return (
                        <div
                          key={letter}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs sm:text-[13px] ${cls}`}
                        >
                          <span className="font-mono font-semibold shrink-0">{letter}.</span>
                          <span className="flex-1">
                            <MathText text={question.options[letter]} />
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {isCorrect && (
                    <div className="mt-2.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTakeaways((prev) => ({
                            ...prev,
                            [question.id]: !prev[question.id],
                          }))
                        }
                        className="text-xs font-medium text-[#0F766E] hover:underline"
                      >
                        {showTakeaway ? 'Hide Key Takeaway' : 'View Key Takeaway'}
                      </button>
                    </div>
                  )}

                  {showTakeaway && (
                    <div className="mt-2.5 rounded-lg border border-[#F59E0B] bg-[#FFFBEB] p-3 text-xs sm:text-[13px] leading-relaxed text-[#78350F]">
                      <div className="flex items-start gap-2">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                        <div className="flex-1">
                          {!isCorrect && (
                            <div className="font-semibold text-[#92400E] mb-0.5">
                              Correct Answer: {question.correct}
                            </div>
                          )}
                          <MathText text={question.explanation} />
                          {question.trapNote && (
                            <p className="mt-1 font-medium text-[#92400E]">
                              <MathText text={question.trapNote} />
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: EXAM LOBBY (5 Zero-Overlap Models)
  // =========================================================================
  return (
    <div className="mx-auto w-full max-w-5xl px-3 sm:px-6 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E6E2D8]">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#1E293B]">
            Timed Mock Exams (5 Zero-Overlap Models)
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
            100 unique MCQs across 5 distinct exams · Balanced across Labs 1–3 &amp; Simulations
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {MOCK_EXAMS.map((exam) => {
          const inProgress = history.activeAttempts[exam.id];
          const best = history.bestScores[exam.id];
          const lastDone = history.lastCompleted[exam.id];
          const inProgressAnswered = inProgress
            ? Object.keys(inProgress.answers).length
            : 0;

          let statusText = 'Not Started';
          let statusColor = 'text-[#64748B]';
          if (inProgress) {
            statusText = `In Progress · ${inProgressAnswered}/20 answered`;
            statusColor = 'text-[#D97706]';
          } else if (best) {
            statusText = `Completed · Best: ${best.score}/${best.total}`;
            statusColor = 'text-[#059669]';
          }

          return (
            <div
              key={exam.id}
              className="flex flex-col justify-between rounded-xl border border-[#E6E2D8] bg-white p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#475569] font-mono tabular-nums">
                  <span>20 MCQs · {exam.durationMinutes} Min</span>
                  <span className={`font-sans font-medium ${statusColor}`}>{statusText}</span>
                </div>

                <h2 className="mt-2 text-base font-semibold text-[#1E293B]">{exam.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">{exam.subtitle}</p>
              </div>

              <div className="mt-4 flex items-center gap-2 pt-3 border-t border-[#F1EDE4]">
                {inProgress ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartOrResume(exam, false)}
                      className="flex-1 min-h-[42px] rounded-lg bg-[#0F766E] px-3 py-2 text-sm font-medium text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
                    >
                      Resume Exam
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartOrResume(exam, true)}
                      aria-label={`Restart ${exam.title}`}
                      className="min-h-[42px] rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap"
                    >
                      Restart
                    </button>
                  </>
                ) : best ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartOrResume(exam, true)}
                      className="flex-1 min-h-[42px] rounded-lg bg-[#0F766E] px-3 py-2 text-sm font-medium text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
                    >
                      Retake
                    </button>
                    {lastDone && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewExamId(exam.id);
                          setReviewFilter('all');
                        }}
                        className="min-h-[42px] rounded-lg border border-[#E6E2D8] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] hover:border-[#0F766E] hover:bg-[#F0FDFA] transition-colors whitespace-nowrap"
                      >
                        Review
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleStartOrResume(exam, true)}
                    className="w-full min-h-[42px] rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white hover:bg-[#115E59] transition-colors whitespace-nowrap"
                  >
                    Start Exam
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
