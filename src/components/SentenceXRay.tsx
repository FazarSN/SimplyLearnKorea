import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { analyzeSentence, getPronunciationGuide } from '../lib/korean';
import { speakKorean, speakKoreanSlow } from '../lib/speech';
import type { VocabCard } from '../types';

interface SentenceXRayProps {
  sentenceKo: string;
  targetCard?: VocabCard;
  compact?: boolean;
}

export function SentenceXRay({ sentenceKo, targetCard, compact = false }: SentenceXRayProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const tokens = analyzeSentence(sentenceKo, targetCard);
  const pron = getPronunciationGuide(sentenceKo);

  const selectedToken =
    selectedIdx !== null && tokens[selectedIdx] ? tokens[selectedIdx] : null;

  return (
    <div
      className={`space-y-2.5 text-left ${compact ? 'text-xs' : 'text-sm'}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Token chips with stem + particle breakdown */}
      <div className="flex flex-wrap gap-1.5">
        {tokens.map((tok, idx) => {
          const isSelected = selectedIdx === idx;
          const hasAffix = Boolean(tok.affix);
          return (
            <button
              key={`${tok.clean}-${idx}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedIdx((cur) => (cur === idx ? null : idx));
              }}
              className="font-kr inline-flex items-center gap-0.5 rounded-xl border px-2 py-1 text-xs transition-colors"
              style={{
                borderColor: isSelected
                  ? 'var(--accent)'
                  : tok.isTarget
                    ? 'var(--accent)'
                    : 'var(--border)',
                backgroundColor: isSelected
                  ? 'var(--accent-soft)'
                  : tok.isTarget
                    ? 'var(--accent-soft)'
                    : 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              <span className={tok.isTarget ? 'font-bold' : 'font-medium'}>{tok.stem}</span>
              {hasAffix && (
                <span
                  className="rounded-md px-1 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: 'var(--amber-soft)',
                    color: 'var(--amber)',
                  }}
                >
                  +{tok.affix}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Caption for tapped token */}
      {selectedToken ? (
        <div
          className="rounded-xl px-3 py-2 text-[11px] leading-relaxed"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}
        >
          <span className="font-kr font-semibold" style={{ color: 'var(--text)' }}>
            {selectedToken.stem}
          </span>
          {selectedToken.affix && selectedToken.role ? (
            <>
              {' + '}
              <span className="font-kr font-semibold" style={{ color: 'var(--amber)' }}>
                {selectedToken.affix}
              </span>
              {` → ${selectedToken.role}`}
            </>
          ) : selectedToken.isTarget ? (
            ' → today’s target word'
          ) : (
            ' → standalone word (no particle/ending split)'
          )}
        </div>
      ) : (
        <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
          Tap any chunk above to inspect its particle or verb ending.
        </p>
      )}

      {/* Pure-Hangul sound-shift pronunciation line */}
      {pron.hasShift && (
        <div
          className="flex items-start justify-between gap-2 rounded-xl border px-3 py-2"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface)',
          }}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              <span className="font-medium" style={{ color: 'var(--text-tertiary)' }}>
                Sounds like:{' '}
              </span>
              <span className="font-kr font-semibold" style={{ color: 'var(--accent-text)' }}>
                [{pron.pronounced}]
              </span>
            </p>
            {pron.note && (
              <p className="text-[10px] leading-snug" style={{ color: 'var(--text-tertiary)' }}>
                {pron.note}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Play sentence normal speed"
              onClick={(e) => {
                e.stopPropagation();
                speakKorean(sentenceKo, 0.9);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Play sentence slow speed"
              onClick={(e) => {
                e.stopPropagation();
                speakKoreanSlow(sentenceKo);
              }}
              className="rounded-lg px-1.5 py-1 text-[10px] font-semibold"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
            >
              0.6×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
