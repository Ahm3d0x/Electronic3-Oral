import React, { useEffect } from 'react';
import { RotateCcw, Search, Shuffle, X } from 'lucide-react';
import { LabFilter, StatusFilter } from '../types/mcq';
import { LAB_CATEGORIES } from '../data/mcqs';
import { PracticeStats } from '../utils/examEngine';

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  labFilter: LabFilter;
  onLabFilterChange: (lab: LabFilter) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (status: StatusFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  isShuffled: boolean;
  onToggleShuffle: () => void;
  onRequestReset: () => void;
  onStartRetryMissed: () => void;
  stats: PracticeStats;
  bookmarkCount: number;
  filteredCount: number;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All Questions' },
  { value: 'unanswered', label: 'Unanswered' },
  { value: 'incorrect', label: 'Review Incorrect Only' },
  { value: 'correct', label: 'Correct' },
  { value: 'bookmarked', label: 'Bookmarked' },
];

export const FilterDrawer: React.FC<FilterDrawerProps> = ({
  open,
  onClose,
  labFilter,
  onLabFilterChange,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  isShuffled,
  onToggleShuffle,
  onRequestReset,
  onStartRetryMissed,
  stats,
  bookmarkCount,
  filteredCount,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const labOptions: LabFilter[] = ['All', ...LAB_CATEGORIES];

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#1E293B]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-drawer-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-sm flex-col bg-white border-l border-[#E6E2D8] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E2D8] px-4 py-3.5">
          <div>
            <h2 id="filter-drawer-title" className="text-base font-semibold text-[#1E293B]">
              Filter &amp; Practice Controls
            </h2>
            <p className="text-xs text-[#475569] tabular-nums mt-0.5">
              Showing {filteredCount} of {stats.total} MCQs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-[#FAF8F5] hover:text-[#1E293B] transition-colors"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Live Progress Summary */}
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#FAF8F5] border border-[#E6E2D8] p-3 text-center">
            <div>
              <div className="font-mono text-base font-semibold text-[#1E293B] tabular-nums">
                {stats.answered}/{stats.total}
              </div>
              <div className="text-[11px] text-[#475569]">Answered</div>
            </div>
            <div>
              <div className="font-mono text-base font-semibold text-[#059669] tabular-nums">
                {stats.accuracyPercent}%
              </div>
              <div className="text-[11px] text-[#475569]">Accuracy</div>
            </div>
            <div>
              <div className="font-mono text-base font-semibold text-[#E11D48] tabular-nums">
                {stats.incorrect}
              </div>
              <div className="text-[11px] text-[#475569]">Incorrect</div>
            </div>
          </div>

          {/* Search */}
          <div>
            <label htmlFor="mcq-search-input" className="block text-xs font-semibold text-[#475569] mb-1.5">
              Search Questions or Topics
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="mcq-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="e.g. slew rate, CMRR, clamper, pin 6..."
                className="w-full min-h-[42px] rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] pl-9 pr-8 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Clear search query"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#1E293B]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Lab Filter */}
          <div>
            <div className="text-xs font-semibold text-[#475569] mb-2">Filter by Lab Module</div>
            <div className="space-y-1.5">
              {labOptions.map((lab) => {
                const active = labFilter === lab;
                return (
                  <button
                    key={lab}
                    type="button"
                    onClick={() => onLabFilterChange(lab)}
                    className={`w-full min-h-[40px] flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-[#E6E2D8] bg-white text-[#1E293B] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <span className="truncate">{lab === 'All' ? `All Labs (${stats.total} MCQs)` : lab}</span>
                    {active && <span className="text-xs font-semibold shrink-0 ml-2">Active</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <div className="text-xs font-semibold text-[#475569] mb-2">Filter by Status</div>
            <div className="grid grid-cols-1 gap-1.5">
              {STATUS_OPTIONS.map((opt) => {
                const active = statusFilter === opt.value;
                let suffix = '';
                if (opt.value === 'incorrect') suffix = ` (${stats.incorrect})`;
                if (opt.value === 'correct') suffix = ` (${stats.correct})`;
                if (opt.value === 'unanswered') suffix = ` (${stats.total - stats.answered})`;
                if (opt.value === 'bookmarked') suffix = ` (${bookmarkCount})`;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onStatusFilterChange(opt.value)}
                    className={`w-full min-h-[40px] flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-[#E6E2D8] bg-white text-[#1E293B] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <span>
                      {opt.label}
                      <span className="font-mono text-xs opacity-80 tabular-nums">{suffix}</span>
                    </span>
                    {active && <span className="text-xs font-semibold shrink-0 ml-2">Active</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Re-solve Missed, Shuffle & Reset */}
          <div className="border-t border-[#E6E2D8] pt-4 space-y-2">
            {stats.incorrect > 0 && (
              <button
                type="button"
                onClick={onStartRetryMissed}
                className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-lg border border-[#F59E0B] bg-[#FFFBEB] px-3 py-2 text-sm font-semibold text-[#92400E] hover:bg-[#FEF3C7] transition-colors"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Re-solve Missed Fresh ({stats.incorrect})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleShuffle}
              className={`w-full min-h-[42px] flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                isShuffled
                  ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                  : 'border-[#E6E2D8] bg-white text-[#1E293B] hover:bg-[#FAF8F5]'
              }`}
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              <span>{isShuffled ? 'Shuffled Order (Restore Default)' : 'Shuffle Questions'}</span>
            </button>

            <button
              type="button"
              onClick={onRequestReset}
              className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-sm font-medium text-[#BE123C] hover:bg-[#FFE4E6] transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Practice Progress</span>
            </button>
          </div>
        </div>

        <div className="border-t border-[#E6E2D8] p-4 bg-[#FAF8F5]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] transition-colors"
          >
            Done ({filteredCount} MCQs)
          </button>
        </div>
      </div>
    </div>
  );
};
