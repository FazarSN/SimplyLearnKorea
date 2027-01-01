import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  MessageCircle,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { MINI_DIALOGUES } from '../data/dialogues';
import { GRAMMAR_CARDS } from '../data/grammar';
import { getPronunciationGuide } from '../lib/korean';
import { speakKorean, speakKoreanSequence, speakKoreanSlow } from '../lib/speech';
import { SentenceXRay } from './SentenceXRay';

interface ComprehensionViewProps {
  learnedCount: number;
  completedDialogues: string[];
  readGrammarIds: string[];
  onCompleteDialogue: (dialogueId: string) => void;
  onReadGrammar: (grammarId: string) => void;
}

type ImmerseTab = 'dialogues' | 'grammar';

export function ComprehensionView({
  learnedCount,
  completedDialogues,
  readGrammarIds,
  onCompleteDialogue,
  onReadGrammar,
}: ComprehensionViewProps) {
  const [tab, setTab] = useState<ImmerseTab>('dialogues');
  const [unlockAllPreview, setUnlockAllPreview] = useState(false);

  const [openDialogueId, setOpenDialogueId] = useState<string | null>(MINI_DIALOGUES[0]?.id ?? null);
  const [revealedLines, setRevealedLines] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [playingDialogueId, setPlayingDialogueId] = useState<string | null>(null);
  const [playingLineIdx, setPlayingLineIdx] = useState<number | null>(null);
  const stopSeqRef = useRef<(() => void) | null>(null);

  const [openGrammarId, setOpenGrammarId] = useState<string | null>(GRAMMAR_CARDS[0]?.id ?? null);

  useEffect(() => {
    return () => {
      stopSeqRef.current?.();
    };
  }, []);

  const stopPlayback = () => {
    stopSeqRef.current?.();
    stopSeqRef.current = null;
    setPlayingDialogueId(null);
    setPlayingLineIdx(null);
  };

  const handlePlayAll = (dialogueId: string, lines: string[]) => {
    if (playingDialogueId === dialogueId) {
      stopPlayback();
      return;
    }
    stopPlayback();
    setPlayingDialogueId(dialogueId);
    stopSeqRef.current = speakKoreanSequence(
      lines,
      0.86,
      (idx) => setPlayingLineIdx(idx),
      () => {
        setPlayingDialogueId(null);
        setPlayingLineIdx(null);
        stopSeqRef.current = null;
      },
    );
  };

  const handleSelectGrammar = (grammarId: string, unlocked: boolean) => {
    if (!unlocked) return;
    setOpenGrammarId((cur) => {
      const next = cur === grammarId ? null : grammarId;
      if (next) onReadGrammar(grammarId);
      return next;
    });
  };

  return (
    <div className="animate-view mx-auto max-w-2xl space-y-5 px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Immerse</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {learnedCount} {learnedCount === 1 ? 'word' : 'words'} learned ·{' '}
            {completedDialogues.length}/{MINI_DIALOGUES.length} dialogues ·{' '}
            {readGrammarIds.length}/{GRAMMAR_CARDS.length} grammar notes
          </p>
        </div>

        <button
          id="btn-toggle-unlock-all"
          type="button"
          onClick={() => setUnlockAllPreview((v) => !v)}
          className="shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors"
          style={{
            borderColor: unlockAllPreview ? 'var(--accent)' : 'var(--border)',
            backgroundColor: unlockAllPreview ? 'var(--accent-soft)' : 'var(--surface)',
            color: unlockAllPreview ? 'var(--accent-text)' : 'var(--text-secondary)',
          }}
        >
          {unlockAllPreview ? 'Preview: On' : 'Unlock all'}
        </button>
      </header>

      {/* Segmented Switch */}
      <div
        className="grid grid-cols-2 gap-1.5 rounded-2xl p-1"
        style={{ backgroundColor: 'var(--surface-muted)' }}
      >
        <button
          id="tab-dialogues"
          type="button"
          onClick={() => setTab('dialogues')}
          className="inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-colors"
          style={{
            backgroundColor: tab === 'dialogues' ? 'var(--surface)' : 'transparent',
            color: tab === 'dialogues' ? 'var(--text)' : 'var(--text-secondary)',
            boxShadow: tab === 'dialogues' ? 'var(--shadow-sm)' : 'none',
          }}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Mini-Dialogues</span>
        </button>
        <button
          id="tab-grammar"
          type="button"
          onClick={() => {
            stopPlayback();
            setTab('grammar');
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-colors"
          style={{
            backgroundColor: tab === 'grammar' ? 'var(--surface)' : 'transparent',
            color: tab === 'grammar' ? 'var(--text)' : 'var(--text-secondary)',
            boxShadow: tab === 'grammar' ? 'var(--shadow-sm)' : 'none',
          }}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Grammar Guide</span>
        </button>
      </div>

      {/* Mini-Dialogues Tab */}
      {tab === 'dialogues' && (
        <div className="space-y-3">
          {MINI_DIALOGUES.map((dlg) => {
            const unlocked = unlockAllPreview || learnedCount >= dlg.unlockAtWords;
            const completed = completedDialogues.includes(dlg.id);
            const isOpen = unlocked && openDialogueId === dlg.id;
            const isPlaying = playingDialogueId === dlg.id;
            const chosenOption = quizAnswers[dlg.id];
            const quizCorrect = chosenOption === dlg.quiz.correctIndex;

            return (
              <section key={dlg.id} className="surface-card rounded-2xl overflow-hidden">
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return;
                    if (isPlaying) stopPlayback();
                    setOpenDialogueId((cur) => (cur === dlg.id ? null : dlg.id));
                  }}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left disabled:opacity-65"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-kr text-sm font-semibold" style={{ color: 'var(--accent-text)' }}>
                        {dlg.titleKo}
                      </span>
                      <span className="text-sm font-semibold">{dlg.titleEn}</span>
                      {completed && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--good-soft)', color: 'var(--good)' }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Understood
                        </span>
                      )}
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {unlocked
                        ? dlg.situation
                        : `Unlocks at ${dlg.unlockAtWords} words (${Math.max(1, dlg.unlockAtWords - learnedCount)} more)`}
                    </p>
                  </div>

                  {unlocked ? (
                    isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
                    )
                  ) : (
                    <Lock className="h-4 w-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
                  )}
                </button>

                {isOpen && (
                  <div
                    className="border-t p-4 space-y-4"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                        Read in pure 한글 first — tap any line for meaning &amp; X-Ray.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handlePlayAll(
                            dlg.id,
                            dlg.lines.map((l) => l.ko),
                          )
                        }
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white"
                        style={{ backgroundColor: 'var(--accent)' }}
                      >
                        {isPlaying ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        <span>{isPlaying ? 'Stop' : 'Play All'}</span>
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {dlg.lines.map((line, idx) => {
                        const lineKey = `${dlg.id}:${idx}`;
                        const revealed = Boolean(revealedLines[lineKey]);
                        const activeLine = isPlaying && playingLineIdx === idx;
                        return (
                          <div
                            key={lineKey}
                            className="rounded-2xl border p-3.5 space-y-2 transition-colors"
                            style={{
                              borderColor: activeLine ? 'var(--accent)' : 'var(--border)',
                              backgroundColor: activeLine
                                ? 'var(--accent-soft)'
                                : line.speaker === 'A'
                                  ? 'var(--bg)'
                                  : 'var(--surface-muted)',
                            }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedLines((prev) => ({
                                    ...prev,
                                    [lineKey]: !prev[lineKey],
                                  }))
                                }
                                className="min-w-0 flex-1 text-left space-y-0.5"
                              >
                                <span
                                  className="text-[10px] font-bold uppercase tracking-wider"
                                  style={{ color: 'var(--text-tertiary)' }}
                                >
                                  Speaker {line.speaker}
                                </span>
                                <p className="font-kr text-base font-medium leading-relaxed">
                                  {line.ko}
                                </p>
                              </button>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  aria-label={`Play line ${idx + 1}`}
                                  onClick={() => speakKorean(line.ko, 0.9)}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                                  style={{
                                    backgroundColor: 'var(--surface)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Play line ${idx + 1} slowly`}
                                  onClick={() => speakKoreanSlow(line.ko)}
                                  className="rounded-lg px-1.5 py-1 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: 'var(--surface)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  0.6×
                                </button>
                              </div>
                            </div>

                            {revealed && (
                              <div
                                className="border-t pt-2.5 space-y-2.5"
                                style={{ borderColor: 'var(--border)' }}
                              >
                                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                                  {line.en}
                                </p>
                                <SentenceXRay sentenceKo={line.ko} compact />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Quick 1-Question Comprehension Check */}
                    <div
                      className="rounded-2xl border p-4 space-y-2.5"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                    >
                      <p className="text-xs font-semibold">{dlg.quiz.question}</p>
                      <div className="flex flex-wrap gap-2">
                        {dlg.quiz.options.map((opt, optIdx) => {
                          const selected = chosenOption === optIdx;
                          const isRight = optIdx === dlg.quiz.correctIndex;
                          let bg = 'var(--surface-muted)';
                          let color = 'var(--text-secondary)';
                          if (selected && isRight) {
                            bg = 'var(--good-soft)';
                            color = 'var(--good)';
                          } else if (selected && !isRight) {
                            bg = 'var(--danger-soft)';
                            color = 'var(--danger)';
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setQuizAnswers((prev) => ({ ...prev, [dlg.id]: optIdx }));
                                if (isRight) {
                                  onCompleteDialogue(dlg.id);
                                }
                              }}
                              className="rounded-xl px-3.5 py-2 text-xs font-medium transition-colors"
                              style={{ backgroundColor: bg, color }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {chosenOption !== undefined && (
                        <p
                          className="text-[11px] font-medium"
                          style={{ color: quizCorrect ? 'var(--good)' : 'var(--danger)' }}
                        >
                          {quizCorrect
                            ? 'Exact match! Dialogue marked understood.'
                            : 'Not quite — listen again or tap a line to check.'}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Grammar Guide Tab */}
      {tab === 'grammar' && (
        <div className="space-y-3">
          {GRAMMAR_CARDS.map((card) => {
            const unlocked = unlockAllPreview || learnedCount >= card.unlockAtWords;
            const read = readGrammarIds.includes(card.id);
            const isOpen = unlocked && openGrammarId === card.id;

            return (
              <section key={card.id} className="surface-card rounded-2xl overflow-hidden">
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handleSelectGrammar(card.id, unlocked)}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left disabled:opacity-65"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{card.title}</span>
                      <span
                        className="font-kr rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        {card.patternKo}
                      </span>
                      {read && (
                        <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--good)' }} />
                      )}
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {unlocked
                        ? card.summary
                        : `Unlocks at ${card.unlockAtWords} words (${Math.max(1, card.unlockAtWords - learnedCount)} more)`}
                    </p>
                  </div>
                  {unlocked ? (
                    isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
                    )
                  ) : (
                    <Lock className="h-4 w-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
                  )}
                </button>

                {isOpen && (
                  <div
                    className="border-t p-4 space-y-4"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {card.points.map((pt, i) => (
                        <li key={i} className="flex gap-2">
                          <span style={{ color: 'var(--accent-text)' }}>•</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="space-y-2.5">
                      {card.examples.map((ex, i) => {
                        const pron = getPronunciationGuide(ex.ko);
                        return (
                          <div
                            key={i}
                            className="rounded-xl border p-3 space-y-1.5"
                            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                <p className="font-kr text-sm font-medium">{ex.ko}</p>
                                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                  {ex.en}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  aria-label={`Play ${ex.ko}`}
                                  onClick={() => speakKorean(ex.ko, 0.9)}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg"
                                  style={{
                                    backgroundColor: 'var(--surface-muted)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Play ${ex.ko} slowly`}
                                  onClick={() => speakKoreanSlow(ex.ko)}
                                  className="rounded-lg px-1.5 py-1 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: 'var(--surface-muted)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  0.6×
                                </button>
                              </div>
                            </div>
                            {pron.hasShift && (
                              <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                                Sounds like:{' '}
                                <span className="font-kr font-semibold" style={{ color: 'var(--accent-text)' }}>
                                  [{pron.pronounced}]
                                </span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
