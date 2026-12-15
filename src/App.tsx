import { useEffect, useMemo, useState } from 'react';
import { AppTab, LabFilter, MockExamHistory, OptionLetter, PracticeState, StatusFilter } from './types/mcq';
import { MCQS } from './data/mcqs';
import {
  computePracticeStats,
  filterQuestions,
  safeLoadFromStorage,
  safeSaveToStorage,
  shuffleIds,
} from './utils/examEngine';
import { PracticeView } from './components/PracticeView';
import { MockExamView } from './components/MockExamView';
import { CheatSheetView } from './components/CheatSheetView';
import { FilterDrawer } from './components/FilterDrawer';
import { ConfirmModal } from './components/ConfirmModal';

const PRACTICE_STORAGE_KEY = 'opamp_lab_mcq_practice_v1';
const EXAMS_STORAGE_KEY = 'opamp_lab_mcq_exams_v1';

const DEFAULT_PRACTICE_STATE: PracticeState = {
  answers: {},
  bookmarks: [],
  currentIndex: 0,
  labFilter: 'All',
  statusFilter: 'all',
  searchQuery: '',
  shuffledOrder: null,
};

const DEFAULT_EXAM_HISTORY: MockExamHistory = {
  activeAttempts: {},
  bestScores: {},
  lastCompleted: {},
};

const TABS: { id: AppTab; label: string; shortLabel: string }[] = [
  { id: 'practice', label: 'Practice (150 MCQs)', shortLabel: 'Practice (150)' },
  { id: 'exams', label: 'Mock Exams (5)', shortLabel: 'Mock Exams (5)' },
  { id: 'cheatsheet', label: 'Cheat-Sheet', shortLabel: 'Cheat-Sheet' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const [practice, setPractice] = useState<PracticeState>(() =>
    safeLoadFromStorage<PracticeState>(PRACTICE_STORAGE_KEY, DEFAULT_PRACTICE_STATE)
  );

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
    setPractice((prev) => ({ ...prev, labFilter, currentIndex: 0 }));
  };

  const handleStatusFilterChange = (statusFilter: StatusFilter) => {
    setPractice((prev) => ({ ...prev, statusFilter, currentIndex: 0 }));
  };

  const handleSearchQueryChange = (searchQuery: string) => {
    setPractice((prev) => ({ ...prev, searchQuery, currentIndex: 0 }));
  };

  const handleToggleShuffle = () => {
    setPractice((prev) => ({
      ...prev,
      shuffledOrder: prev.shuffledOrder ? null : shuffleIds(MCQS.map((q) => q.id)),
      currentIndex: 0,
    }));
  };

  const handleClearFilters = () => {
    setPractice((prev) => ({
      ...prev,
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
      {/* Compact Single-Row Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E2D8] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-12 sm:h-14 max-w-6xl items-center justify-between gap-4 px-3 sm:px-6">
          <span className="hidden md:inline-block text-sm font-bold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0">
            Op-Amp Lab Prep
          </span>

          <nav
            className="flex flex-1 md:flex-initial items-center justify-around md:justify-center gap-1 sm:gap-6 h-full"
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
                  className={`relative h-full inline-flex items-center px-2 sm:px-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                    isActive
                      ? 'text-[#0F766E] font-semibold'
                      : 'text-[#475569] hover:text-[#1E293B]'
                  }`}
                >
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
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

          <span className="hidden md:inline-block font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap shrink-0">
            {practiceStats.answered}/150 done
          </span>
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
            onSelectAnswer={handleSelectAnswer}
            onToggleBookmark={handleToggleBookmark}
            onChangeIndex={(idx) => setPractice((prev) => ({ ...prev, currentIndex: idx }))}
            onOpenFilters={() => setFilterDrawerOpen(true)}
            onClearFilters={handleClearFilters}
            onRetrySingleQuestion={handleRetrySingleQuestion}
          />
        )}

        {activeTab === 'exams' && (
          <MockExamView history={examHistory} onUpdateHistory={setExamHistory} />
        )}

        {activeTab === 'cheatsheet' && <CheatSheetView />}
      </main>

      {/* Subtle Compact Footer */}
      <footer className="py-1.5 text-center text-[11px] text-[#94A3B8]">
        <span>© 2026 Electronics Lab Op-Amp Prep</span>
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
