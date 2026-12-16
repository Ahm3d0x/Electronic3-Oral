import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Lightbulb,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import { LabFilter, McqQuestion, OptionLetter, StatusFilter } from '../types/mcq';
import { findNextUnansweredIndex, PracticeStats } from '../utils/examEngine';
import { MathText } from './MathText';
import { FigurePreview } from './FigurePreview';

interface PracticeViewProps {
  questions: McqQuestion[];
  currentIndex: number;
  answers: Record<number, OptionLetter>;
  bookmarks: number[];
  stats: PracticeStats;
  labFilter: LabFilter;
  statusFilter: StatusFilter;
  searchQuery: string;
  isShuffled: boolean;
  isRetrySession: boolean;
  onSelectAnswer: (questionId: number, letter: OptionLetter) => void;
  onToggleBookmark: (questionId: number) => void;
  onChangeIndex: (index: number) => void;
  onOpenFilters: () => void;
  onClearFilters: () => void;
  onRetrySingleQuestion: (questionId: number) => void;
  onToggleIncorrectFilter: () => void;
  onStartRetryMissed: () => void;
  onExitRetrySession: () => void;
}

const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D'];

export const PracticeView: React.FC<PracticeViewProps> = ({
  questions,
  currentIndex,
  answers,
  bookmarks,
  stats,
  labFilter,
  statusFilter,
  searchQuery,
  isShuffled,
  isRetrySession,
  onSelectAnswer,
  onToggleBookmark,
  onChangeIndex,
  onOpenFilters,
  onClearFilters,
  onRetrySingleQuestion,
  onToggleIncorrectFilter,
  onStartRetryMissed,
  onExitRetrySession,
}) => {
  const [showCorrectTakeaway, setShowCorrectTakeaway] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);

  const safeIndex = questions.length > 0 ? Math.min(Math.max(0, currentIndex), questions.length - 1) : 0;
  const currentQuestion = questions[safeIndex] ?? null;

  // Reset takeaway toggle whenever navigating to a different question
  useEffect(() => {
    setShowCorrectTakeaway(false);
  }, [currentQuestion?.id]);

  // Keyboard shortcuts for desktop efficiency (Left/Right arrows, 1-4 / A-D)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (!currentQuestion) return;

      if (e.key === 'ArrowRight' && safeIndex < questions.length - 1) {
        onChangeIndex(safeIndex + 1);
      } else if (e.key === 'ArrowLeft' && safeIndex > 0) {
        onChangeIndex(safeIndex - 1);
      } else if (!answers[currentQuestion.id]) {
        const keyMap: Record<string, OptionLetter> = {
          '1': 'A',
          '2': 'B',
          '3': 'C',
          '4': 'D',
          a: 'A',
          b: 'B',
          c: 'C',
          d: 'D',
        };
        const chosen = keyMap[e.key.toLowerCase()];
        if (chosen) {
          onSelectAnswer(currentQuestion.id, chosen);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestion, safeIndex, questions.length, answers, onChangeIndex, onSelectAnswer]);

  const activeFilterCount =
    (labFilter !== 'All' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (searchQuery.trim().length > 0 ? 1 : 0) +
    (isShuffled ? 1 : 0);

  if (!currentQuestion) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-2 pb-3 text-xs text-[#475569]">
          <div className="flex items-center gap-2 font-mono tabular-nums truncate">
            <span>0 matching MCQs</span>
            <span aria-hidden="true">·</span>
            <span>Score {stats.correct}/{stats.answered}</span>
          </div>
          <button
            type="button"
            onClick={onOpenFilters}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2D8] bg-white px-3 py-1.5 text-xs font-medium text-[#1E293B] hover:border-[#0F766E] hover:bg-[#F0FDFA] transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
            <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </div>

        <div className="rounded-xl border border-[#E6E2D8] bg-white p-8 text-center shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
          <h2 className="text-base font-semibold text-[#1E293B]">No questions match your current filter</h2>
          <p className="mt-1.5 text-sm text-[#475569]">
            {statusFilter === 'incorrect'
              ? 'Great work — you have no incorrect answers to review right now.'
              : statusFilter === 'bookmarked'
              ? 'You have not bookmarked any questions yet.'
              : 'Try adjusting your search query or switching back to all labs.'}
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white hover:bg-[#115E59] transition-colors"
          >
            Show All {stats.total} MCQs
          </button>
        </div>
      </div>
    );
  }

  const selectedAnswer = answers[currentQuestion.id];
  const isLocked = selectedAnswer !== undefined;
  const isCorrect = isLocked && selectedAnswer === currentQuestion.correct;
  const isWrong = isLocked && selectedAnswer !== currentQuestion.correct;
  const isBookmarked = bookmarks.includes(currentQuestion.id);
  const bookmarkSet = new Set(bookmarks);
  const nextUnansweredIdx = findNextUnansweredIndex(questions, answers, safeIndex);

  const retrySolvedCount = isRetrySession
    ? questions.filter((q) => answers[q.id] === q.correct).length
    : 0;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col px-3 sm:px-6 pt-2 pb-2">
      {/* Compact Single-Line Status & Quick Actions Strip */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 pb-2">
        <div className="flex items-center gap-1 sm:gap-2 text-[11.5px] sm:text-xs text-[#475569] min-w-0">
          <span className="font-mono font-semibold text-[#1E293B] tabular-nums whitespace-nowrap">
            {safeIndex + 1}<span className="hidden sm:inline"> </span>/<span className="hidden sm:inline"> </span>{questions.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums whitespace-nowrap">
            <span className="hidden sm:inline">Score </span>{stats.correct}/{stats.answered}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums whitespace-nowrap text-[#0F766E] font-medium">
            {stats.accuracyPercent}%
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* One-Tap Missed Questions Review Toggle */}
          {!isRetrySession && stats.incorrect > 0 && (
            <button
              type="button"
              onClick={onToggleIncorrectFilter}
              aria-pressed={statusFilter === 'incorrect'}
              className={`min-h-[34px] sm:min-h-[36px] inline-flex items-center gap-1 rounded-lg border px-1.5 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'incorrect'
                  ? 'border-[#E11D48] bg-[#FFF1F2] text-[#BE123C]'
                  : 'border-[#FECDD3] bg-white text-[#E11D48] hover:bg-[#FFF1F2]'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">Wrong ({stats.incorrect})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBookmark(currentQuestion.id)}
            aria-label={isBookmarked ? `Remove bookmark for question ${currentQuestion.id}` : `Bookmark question ${currentQuestion.id}`}
            aria-pressed={isBookmarked}
            className={`flex h-[34px] w-[34px] sm:h-9 sm:w-9 items-center justify-center rounded-lg border transition-colors ${
              isBookmarked
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#E6E2D8] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#1E293B]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenFilters}
            className={`min-h-[34px] sm:min-h-[36px] inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border px-2 sm:px-2.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeFilterCount > 0
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#E6E2D8] bg-white text-[#1E293B] hover:border-[#0F766E] hover:bg-[#F0FDFA]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </div>
      </div>

      {/* Contextual Bar when Reviewing Wrong Questions or Re-Solving Missed */}
      {statusFilter === 'incorrect' && !isRetrySession && stats.incorrect > 0 && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-xs">
          <span className="font-medium text-[#9F1239] truncate">
            Reviewing {questions.length} missed {questions.length === 1 ? 'question' : 'questions'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onStartRetryMissed}
              className="inline-flex items-center gap-1 rounded-md bg-[#E11D48] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#BE123C] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Re-solve Missed ({stats.incorrect})</span>
            </button>
            <button
              type="button"
              onClick={onToggleIncorrectFilter}
              aria-label="Exit wrong review mode"
              className="text-[#9F1239] hover:text-[#881337] p-0.5"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {isRetrySession && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3 py-2 text-xs">
          <span className="font-medium text-[#0F766E] truncate tabular-nums">
            Re-solve Missed Drill · {retrySolvedCount}/{questions.length} fixed
          </span>
          <button
            type="button"
            onClick={onExitRetrySession}
            className="inline-flex items-center gap-1 rounded-md border border-[#0F766E]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/40 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Back to All {stats.total}</span>
          </button>
        </div>
      )}

      {/* Main Question Card */}
      <article className="rounded-xl border border-[#E6E2D8] bg-white p-3.5 sm:p-6 shadow-[0_1px_3px_rgba(30,41,59,0.05)]">
        {/* Unboxed Metadata Kicker */}
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#475569] mb-2">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span className="font-medium text-[#0F766E] truncate">{currentQuestion.lab}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{currentQuestion.topic}</span>
          </div>
          <span className="font-mono text-[11px] text-[#64748B] shrink-0 tabular-nums">
            #{currentQuestion.id}
          </span>
        </div>

        {/* Question Stem */}
        <h1 className="text-[14.5px] sm:text-[17px] font-medium leading-snug sm:leading-relaxed text-[#1E293B] mb-2.5 sm:mb-3.5">
          <MathText text={currentQuestion.question} />
        </h1>

        {/* Optional Lab Figure Schematic / Waveform */}
        {currentQuestion.figure && (
          <FigurePreview
            src={currentQuestion.figure}
            caption={currentQuestion.figureCaption}
          />
        )}

        {/* 4 Multiple-Choice Options */}
        <div className="space-y-2 sm:space-y-2.5" role="radiogroup" aria-label={`Options for question ${currentQuestion.id}`}>
          {OPTION_LETTERS.map((letter) => {
            const optionText = currentQuestion.options[letter];
            const isSelected = selectedAnswer === letter;
            const isCorrectOption = currentQuestion.correct === letter;

            let stateClass =
              'border-[#E6E2D8] bg-white text-[#1E293B] hover:border-[#0F766E]/60 hover:bg-[#F0FDFA]/70 cursor-pointer';
            let badgeClass = 'border-[#E6E2D8] bg-[#FAF8F5] text-[#475569]';

            if (isLocked) {
              if (isCorrectOption) {
                stateClass = 'border-[#059669] bg-[#ECFDF5] text-[#064E3B] cursor-default';
                badgeClass = 'border-[#059669] bg-[#059669] text-white';
              } else if (isSelected) {
                stateClass = 'border-[#E11D48] bg-[#FFF1F2] text-[#881337] cursor-default';
                badgeClass = 'border-[#E11D48] bg-[#E11D48] text-white';
              } else {
                stateClass = 'border-[#E6E2D8] bg-[#FAF8F5]/50 text-[#64748B] cursor-default opacity-75';
                badgeClass = 'border-[#E6E2D8] bg-[#FAF8F5] text-[#94A3B8]';
              }
            }

            return (
              <button
                key={letter}
                type="button"
                disabled={isLocked}
                onClick={() => onSelectAnswer(currentQuestion.id, letter)}
                aria-label={`Option ${letter}: ${optionText}`}
                className={`w-full min-h-[44px] flex items-start gap-2.5 sm:gap-3 rounded-lg border px-3 py-2 sm:px-3.5 sm:py-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${stateClass}`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold transition-colors ${badgeClass}`}
                >
                  {letter}
                </span>
                <span className="flex-1 text-[13.5px] sm:text-[14.5px] leading-snug">
                  <MathText text={optionText} />
                </span>
                {isLocked && isCorrectOption && (
                  <CheckCircle2
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#059669]"
                    aria-label="Correct answer"
                  />
                )}
                {isLocked && isSelected && !isCorrectOption && (
                  <XCircle
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#E11D48]"
                    aria-label="Incorrect selection"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Smart Hint / Explanation Box (Auto-revealed on Wrong; Optional Toggle on Correct) */}
        {isWrong && (
          <div
            className="mt-3 rounded-lg border border-[#F59E0B] bg-[#FFFBEB] p-3 text-[#78350F]"
            role="status"
          >
            <div className="flex items-start gap-2">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
              <div className="flex-1 text-xs sm:text-[13px] leading-relaxed">
                <div className="font-semibold text-[#92400E] mb-0.5">
                  Incorrect ({selectedAnswer}) — Correct Answer: {currentQuestion.correct}
                </div>
                <p>
                  <MathText text={currentQuestion.explanation} />
                </p>
                {currentQuestion.trapNote && (
                  <p className="mt-1.5 text-[#92400E] font-medium">
                    <MathText text={currentQuestion.trapNote} />
                  </p>
                )}
              </div>
            </div>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => onRetrySingleQuestion(currentQuestion.id)}
                className="inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/60 bg-white px-2.5 py-1 text-xs font-medium text-[#92400E] hover:bg-[#FEF3C7] transition-colors"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Re-solve This Question</span>
              </button>
            </div>
          </div>
        )}

        {isCorrect && (
          <div className="mt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Correct ({currentQuestion.correct})</span>
              </span>
              <button
                type="button"
                onClick={() => setShowCorrectTakeaway((prev) => !prev)}
                className="text-xs font-medium text-[#0F766E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded px-1 py-0.5"
              >
                {showCorrectTakeaway ? 'Hide Key Takeaway' : 'View Key Takeaway'}
              </button>
            </div>
            {showCorrectTakeaway && (
              <div className="mt-2 rounded-lg border border-[#F59E0B]/70 bg-[#FFFBEB] p-3 text-xs sm:text-[13px] leading-relaxed text-[#78350F]">
                <MathText text={currentQuestion.explanation} />
                {currentQuestion.trapNote && (
                  <p className="mt-1.5 font-medium text-[#92400E]">
                    <MathText text={currentQuestion.trapNote} />
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </article>

      {/* Prev / Jump-to-Question Grid Toggle / Next Bar */}
      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#E6E2D8] bg-white px-2.5 py-2 shadow-[0_1px_2px_rgba(30,41,59,0.04)]">
        <button
          type="button"
          disabled={safeIndex === 0}
          onClick={() => onChangeIndex(safeIndex - 1)}
          className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-[#E6E2D8] bg-white px-3 sm:px-4 py-1.5 text-sm font-medium text-[#1E293B] hover:border-[#0F766E] hover:bg-[#F0FDFA] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Prev</span>
        </button>

        <button
          type="button"
          onClick={() => setGridOpen((prev) => !prev)}
          aria-expanded={gridOpen}
          aria-controls="practice-question-grid"
          className={`min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg border px-3 sm:px-4 py-1.5 font-mono text-xs sm:text-sm font-medium tabular-nums transition-colors whitespace-nowrap ${
            gridOpen
              ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
              : 'border-[#E6E2D8] bg-[#FAF8F5] text-[#1E293B] hover:border-[#0F766E] hover:bg-[#F0FDFA]'
          }`}
        >
          <LayoutGrid className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          <span>
            {safeIndex + 1} / {questions.length}
          </span>
        </button>

        <button
          type="button"
          disabled={safeIndex >= questions.length - 1}
          onClick={() => onChangeIndex(safeIndex + 1)}
          className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg bg-[#0F766E] px-4 sm:px-5 py-1.5 text-sm font-medium text-white hover:bg-[#115E59] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Expandable Numbered Question Grid ("Jump to Question") */}
      {gridOpen && (
        <section
          id="practice-question-grid"
          aria-label="Jump to Question"
          className="mt-2.5 rounded-xl border border-[#E6E2D8] bg-white p-3.5 sm:p-4 shadow-[0_1px_3px_rgba(30,41,59,0.05)]"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <h2 className="text-sm font-semibold text-[#1E293B]">Jump to Question</h2>
            <div className="flex items-center gap-2">
              {nextUnansweredIdx !== -1 && (
                <button
                  type="button"
                  onClick={() => onChangeIndex(nextUnansweredIdx)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E6E2D8] bg-[#FAF8F5] px-2 py-1 text-[11px] font-medium text-[#1E293B] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors whitespace-nowrap"
                >
                  <SkipForward className="h-3 w-3" aria-hidden="true" />
                  <span>Next Unanswered</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setGridOpen(false)}
                className="text-xs font-semibold text-[#0F766E] hover:underline px-1 py-0.5"
              >
                Close
              </button>
            </div>
          </div>

          {/* Quick Missed-Questions Actions & Color Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#F1EDE4] text-[11px] text-[#475569]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#ECFDF5] border border-[#059669]" aria-hidden="true" />
                Correct
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#FFF1F2] border border-[#E11D48]" aria-hidden="true" />
                Wrong
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-white border border-[#E6E2D8]" aria-hidden="true" />
                Unanswered
              </span>
            </div>

            {stats.incorrect > 0 && !isRetrySession && (
              <button
                type="button"
                onClick={() => {
                  onStartRetryMissed();
                  setGridOpen(false);
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#E11D48] hover:underline whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Re-solve {stats.incorrect} Missed Fresh</span>
              </button>
            )}
          </div>

          {/* Scrollable Numbered Grid */}
          <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1">
            {questions.map((q, idx) => {
              const ans = answers[q.id];
              const isCurrent = idx === safeIndex;
              const tileCorrect = ans !== undefined && ans === q.correct;
              const tileWrong = ans !== undefined && ans !== q.correct;
              const tileBookmarked = bookmarkSet.has(q.id);

              let tileClass = 'border-[#E6E2D8] bg-white text-[#475569] hover:border-[#0F766E]/60 hover:bg-[#F0FDFA]/50';
              if (isCurrent) {
                tileClass = 'border-[#0F766E] bg-[#0F766E] text-white font-semibold';
              } else if (tileCorrect) {
                tileClass = 'border-[#6EE7B7] bg-[#ECFDF5] text-[#059669] font-medium hover:border-[#059669]';
              } else if (tileWrong) {
                tileClass = 'border-[#FDA4AF] bg-[#FFF1F2] text-[#E11D48] font-medium hover:border-[#E11D48]';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onChangeIndex(idx)}
                  aria-label={`Jump to question ${idx + 1}${
                    tileCorrect ? ', correct' : tileWrong ? ', incorrect' : ', unanswered'
                  }${tileBookmarked ? ', bookmarked' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`relative h-9 rounded-lg border font-mono text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${tileClass}`}
                >
                  {idx + 1}
                  {tileBookmarked && (
                    <span
                      className={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${
                        isCurrent ? 'bg-[#FDE68A]' : 'bg-[#F59E0B]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
