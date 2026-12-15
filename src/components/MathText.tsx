import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  display?: boolean;
}

interface TextSegment {
  type: 'text' | 'math';
  content: string;
  displayMode: boolean;
}

/**
 * Splits a string containing inline $...$ or display $$...$$ LaTeX math
 * into alternating plain text and math segments.
 */
export function parseMathSegments(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: input.slice(lastIndex, match.index),
        displayMode: false,
      });
    }

    if (match[1] !== undefined) {
      segments.push({
        type: 'math',
        content: match[1],
        displayMode: true,
      });
    } else if (match[2] !== undefined) {
      segments.push({
        type: 'math',
        content: match[2],
        displayMode: false,
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: 'text',
      content: input.slice(lastIndex),
      displayMode: false,
    });
  }

  return segments;
}

export const MathText: React.FC<MathTextProps> = React.memo(({ text, className = '', display = false }) => {
  const rendered = useMemo(() => {
    if (display && !text.includes('$')) {
      try {
        const html = katex.renderToString(text, {
          displayMode: true,
          throwOnError: false,
          strict: false,
        });
        return [{ key: 'd-0', type: 'math' as const, html, displayMode: true }];
      } catch {
        return [{ key: 't-0', type: 'text' as const, content: text }];
      }
    }

    const segments = parseMathSegments(text);
    return segments.map((seg, idx) => {
      if (seg.type === 'text') {
        return { key: `t-${idx}`, type: 'text' as const, content: seg.content };
      }
      try {
        const html = katex.renderToString(seg.content, {
          displayMode: seg.displayMode,
          throwOnError: false,
          strict: false,
        });
        return { key: `m-${idx}`, type: 'math' as const, html, displayMode: seg.displayMode };
      } catch {
        return { key: `f-${idx}`, type: 'text' as const, content: seg.content };
      }
    });
  }, [text, display]);

  return (
    <span className={className}>
      {rendered.map((item) =>
        item.type === 'text' ? (
          <React.Fragment key={item.key}>{item.content}</React.Fragment>
        ) : (
          <span
            key={item.key}
            className={item.displayMode ? 'block my-1.5' : 'inline-block align-baseline'}
            dangerouslySetInnerHTML={{ __html: item.html }}
          />
        )
      )}
    </span>
  );
});

MathText.displayName = 'MathText';
