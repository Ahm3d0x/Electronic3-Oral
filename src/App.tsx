import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AppTab, LabFilter, MockExamHistory, OptionLetter, PracticeState, StatusFilter } from './types/mcq';
import { MCQS } from './data/mcqs';
import {
  clearAnswersForIds,
  computePracticeStats,
  filterQuestions,
  getIncorrectQuestionIds,
  safeLoadFromStorage,
  safeSaveToStorage,
  shuffleIds,
} from './utils/examEngine';
import { PracticeView } from './components/PracticeView';
import { MockExamView } from './components/MockExamView';
import { CheatSheetView } from './components/CheatSheetView';
import { FilterDrawer } from './components/FilterDrawer';
import { ConfirmModal } from './components/ConfirmModal';

const PRACTICE_STORAGE_KEY = 'opamp_lab_mcq_practice_v2';
const EXAMS_STORAGE_KEY = 'opamp_lab_mcq_exams_v2';

const DEFAULT_PRACTICE_STATE: PracticeState = {
  answers: {},
  bookmarks: [],
  currentIndex: 0,
  labFilter: 'All',
  statusFilter: 'all',
  searchQuery: '',
  shuffledOrder: null,
  retryQueueIds: null,
};

const DEFAULT_EXAM_HISTORY: MockExamHistory = {
  activeAttempts: {},
  bestScores: {},
  lastCompleted: {},
};

const TABS: { id: AppTab; label: string; shortLabel: string }[] = [
  { id: 'practice', label: `Practice (${MCQS.length} MCQs)`, shortLabel: `Practice (${MCQS.length})` },
  { id: 'exams', label: 'Mock Exams (5)', shortLabel: 'Mock Exams (5)' },
  { id: 'cheatsheet', label: 'Cheat-Sheet', shortLabel: 'Cheat-Sheet' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const [practice, setPractice] = useState<PracticeState>(() => {
    const loaded = safeLoadFromStorage<Partial<PracticeState>>(
      PRACTICE_STORAGE_KEY,
      DEFAULT_PRACTICE_STATE
    );
    return {
      ...DEFAULT_PRACTICE_STATE,
      ...loaded,
    };
  });

  const [examHistory, setExamHistory] = useState<MockExamHistory>(() =>
    safeLoadFromStorage<MockExamHistory>(EXAMS_STORAGE_KEY, DEFAULT_EXAM_HISTORY)
  );

  // Persist practice & exam progress automatically in localStorage
  useEffect(() => {
    safeSaveToStorage(PRACTICE_STORAGE_KEY, practice);
  }, [practice]);

  useEffect(() => {
    safeSaveToStorage(EXAMS_STORAGE_KEY, examHistory);
  }, [examHistory]);

  const practiceStats = useMemo(
    () => computePracticeStats(MCQS, practice.answers),
    [practice.answers]
  );

  const filteredQuestions = useMemo(
    () =>
      filterQuestions(MCQS, {
        labFilter: practice.labFilter,
        statusFilter: practice.statusFilter,
        searchQuery: practice.searchQuery,
        answers: practice.answers,
        bookmarks: practice.bookmarks,
        shuffledOrder: practice.shuffledOrder,
        retryQueueIds: practice.retryQueueIds,
      }),
    [practice]
  );

  const handleSelectAnswer = (questionId: number, letter: OptionLetter) => {
    setPractice((prev) => {
      if (prev.answers[questionId] !== undefined) return prev;
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [questionId]: letter,
        },
      };
    });
  };

  const handleRetrySingleQuestion = (questionId: number) => {
    setPractice((prev) => {
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[questionId];
      return {
        ...prev,
        answers: nextAnswers,
      };
    });
  };

  const handleToggleIncorrectFilter = () => {
    setPractice((prev) => ({
      ...prev,
      retryQueueIds: null,
      statusFilter: prev.statusFilter === 'incorrect' ? 'all' : 'incorrect',
      currentIndex: 0,
    }));
  };

  const handleStartRetryMissed = () => {
    setPractice((prev) => {
      const wrongIds = getIncorrectQuestionIds(MCQS, prev.answers);
      if (wrongIds.length === 0) return prev;
      return {
        ...prev,
        answers: clearAnswersForIds(prev.answers, wrongIds),
        retryQueueIds: wrongIds,
        statusFilter: 'all',
        currentIndex: 0,
      };
    });
    setFilterDrawerOpen(false);
    setActiveTab('practice');
  };

  const handleExitRetrySession = () => {
    setPractice((prev) => ({
      ...prev,
      retryQueueIds: null,
      currentIndex: 0,
    }));
  };

  const handleToggleBookmark = (questionId: number) => {
    setPractice((prev) => {
      const exists = prev.bookmarks.includes(questionId);
      const nextBookmarks = exists
        ? prev.bookmarks.filter((id) => id !== questionId)
        : [...prev.bookmarks, questionId];
      return { ...prev, bookmarks: nextBookmarks };
    });
  };

  const handleLabFilterChange = (labFilter: LabFilter) => {
    setPractice((prev) => ({ ...prev, retryQueueIds: null, labFilter, currentIndex: 0 }));
  };

  const handleStatusFilterChange = (statusFilter: StatusFilter) => {
    setPractice((prev) => ({ ...prev, retryQueueIds: null, statusFilter, currentIndex: 0 }));
  };

  const handleSearchQueryChange = (searchQuery: string) => {
    setPractice((prev) => ({ ...prev, retryQueueIds: null, searchQuery, currentIndex: 0 }));
  };

  const handleToggleShuffle = () => {
    setPractice((prev) => ({
      ...prev,
      retryQueueIds: null,
      shuffledOrder: prev.shuffledOrder ? null : shuffleIds(MCQS.map((q) => q.id)),
      currentIndex: 0,
    }));
  };

  const handleClearFilters = () => {
    setPractice((prev) => ({
      ...prev,
      retryQueueIds: null,
      labFilter: 'All',
      statusFilter: 'all',
      searchQuery: '',
      currentIndex: 0,
    }));
  };

  const handleConfirmReset = () => {
    setPractice(DEFAULT_PRACTICE_STATE);
    setResetModalOpen(false);
    setFilterDrawerOpen(false);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF8F5] text-[#1E293B]">
      {/* Compact Top Header with Course Title (Electronics 3 · Oral & Lab) + Navigation Tabs */}
      <header className="sticky top-0 z-30 border-b border-[#E6E2D8] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-3 sm:px-6">
          {/* Desktop: Single unified 3-zone row; Mobile: Compact course bar + tabs */}
          <div className="flex h-10 md:h-14 items-center justify-between gap-3">
            {/* Brand & Subject Name (Visible on Mobile & Desktop) */}
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md bg-[#0F766E] font-mono text-[11px] sm:text-xs font-bold text-white"
                aria-hidden="true"
              >
                E3
              </span>
              <span className="text-[13px] sm:text-sm font-bold tracking-tight text-[#1E293B] truncate whitespace-nowrap">
                Electronics 3 · Oral &amp; Lab
              </span>
            </div>

            {/* Desktop Primary Navigation */}
            <nav
              className="hidden md:flex items-center justify-center gap-6 h-full"
              aria-label="Primary navigation"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative h-full inline-flex items-center px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                      isActive
                        ? 'text-[#0F766E] font-semibold'
                        : 'text-[#475569] hover:text-[#1E293B]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {isActive && (
                      <span
                        className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-t-full bg-[#0F766E]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right Action: Compact Reset Button */}
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden lg:inline-block font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                {practiceStats.answered}/{practiceStats.total} done
              </span>
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                aria-label="Reset practice progress"
                className="h-7 sm:h-8 inline-flex items-center gap-1 rounded-md border border-[#E6E2D8] bg-white px-2 sm:px-2.5 text-[11px] sm:text-xs font-medium text-[#475569] hover:border-[#CBD5E1] hover:text-[#1E293B] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Mobile Primary Navigation Tabs Row */}
          <nav
            className="flex md:hidden items-center justify-around gap-1 h-9 border-t border-[#F1EDE4]"
            aria-label="Mobile navigation"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                    isActive
                      ? 'text-[#0F766E] font-semibold'
                      : 'text-[#475569] hover:text-[#1E293B]'
                  }`}
                >
                  <span>{tab.shortLabel}</span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-t-full bg-[#0F766E]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'practice' && (
          <PracticeView
            questions={filteredQuestions}
            currentIndex={practice.currentIndex}
            answers={practice.answers}
            bookmarks={practice.bookmarks}
            stats={practiceStats}
            labFilter={practice.labFilter}
            statusFilter={practice.statusFilter}
            searchQuery={practice.searchQuery}
            isShuffled={Boolean(practice.shuffledOrder)}
            isRetrySession={Boolean(practice.retryQueueIds && practice.retryQueueIds.length > 0)}
            onSelectAnswer={handleSelectAnswer}
            onToggleBookmark={handleToggleBookmark}
            onChangeIndex={(idx) => setPractice((prev) => ({ ...prev, currentIndex: idx }))}
            onOpenFilters={() => setFilterDrawerOpen(true)}
            onClearFilters={handleClearFilters}
            onRetrySingleQuestion={handleRetrySingleQuestion}
            onToggleIncorrectFilter={handleToggleIncorrectFilter}
            onStartRetryMissed={handleStartRetryMissed}
            onExitRetrySession={handleExitRetrySession}
          />
        )}

        {activeTab === 'exams' && (
          <MockExamView history={examHistory} onUpdateHistory={setExamHistory} />
        )}

        {activeTab === 'cheatsheet' && <CheatSheetView />}
      </main>

      {/* Subtle Compact Footer */}
      <footer className="border-t border-[#E6E2D8] py-2.5 text-center text-xs text-[#475569]">
        <span>
          © 2026 · Made by{' '}
          <a
            href="https://github.com/Ahm3d0x"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#0F766E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] rounded-sm"
          >
            Ahmed Attia
          </a>
        </span>
      </footer>

      {/* Practice Filter Drawer */}
      <FilterDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        labFilter={practice.labFilter}
        onLabFilterChange={handleLabFilterChange}
        statusFilter={practice.statusFilter}
        onStatusFilterChange={handleStatusFilterChange}
        searchQuery={practice.searchQuery}
        onSearchQueryChange={handleSearchQueryChange}
        isShuffled={Boolean(practice.shuffledOrder)}
        onToggleShuffle={handleToggleShuffle}
        onRequestReset={() => setResetModalOpen(true)}
        onStartRetryMissed={handleStartRetryMissed}
        stats={practiceStats}
        bookmarkCount={practice.bookmarks.length}
        filteredCount={filteredQuestions.length}
      />

      {/* Custom Reset Confirmation Modal */}
      <ConfirmModal
        open={resetModalOpen}
        title="Reset all practice progress?"
        message="This will clear all saved practice answers, bookmarks, and filters. Your completed Mock Exam scores will stay saved."
        confirmLabel="Reset Practice"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
}
