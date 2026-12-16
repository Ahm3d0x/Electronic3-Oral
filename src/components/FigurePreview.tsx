import React, { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';

interface FigurePreviewProps {
  src: string;
  caption?: string;
  compact?: boolean;
}

export const FigurePreview: React.FC<FigurePreviewProps> = ({
  src,
  caption = 'Lab circuit figure',
  compact = false,
}) => {
  const [zoomOpen, setZoomOpen] = useState(false);

  // Close zoom modal whenever src changes (e.g. navigating questions)
  useEffect(() => {
    setZoomOpen(false);
  }, [src]);

  useEffect(() => {
    if (!zoomOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setZoomOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [zoomOpen]);

  return (
    <>
      <figure className={compact ? 'mb-2.5' : 'mb-3 sm:mb-3.5'}>
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label={`Zoom ${caption}`}
          className="group relative w-full rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] p-1.5 sm:p-2 text-center hover:border-[#0F766E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
        >
          <img
            key={src}
            src={src}
            alt={caption}
            loading="eager"
            decoding="async"
            className={`mx-auto w-auto max-w-full object-contain rounded ${
              compact ? 'max-h-24 sm:max-h-32' : 'max-h-28 sm:max-h-40'
            }`}
          />
          <span className="mt-1 flex items-center justify-between gap-2 px-1 text-[11px] text-[#475569]">
            <span className="truncate font-medium">{caption}</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#0F766E] shrink-0 group-hover:underline">
              <ZoomIn className="h-3 w-3" aria-hidden="true" />
              <span>Tap to zoom</span>
            </span>
          </span>
        </button>
      </figure>

      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/75 p-3 sm:p-6 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={caption}
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col rounded-xl border border-[#E6E2D8] bg-white p-3 sm:p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#F1EDE4]">
              <span className="text-xs sm:text-sm font-semibold text-[#1E293B] truncate">
                {caption}
              </span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close figure preview"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6E2D8] bg-[#FAF8F5] text-[#475569] hover:text-[#1E293B] hover:border-[#CBD5E1] transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 flex-1 overflow-auto rounded-lg bg-[#FAF8F5] p-2">
              <img
                key={`${src}-zoom`}
                src={src}
                alt={caption}
                decoding="async"
                className="mx-auto h-auto max-h-[75dvh] w-auto max-w-full object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
