import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, PenLine, Pin, Plus, Search, Trash2, Volume2, X } from 'lucide-react';
import { TOPICS } from '../data/vocab';
import { conjugatePredicate, getPronunciationGuide } from '../lib/korean';
import { speakKorean, speakKoreanSlow } from '../lib/speech';
import { formatIntervalLabel, isCardMastered } from '../lib/srs';
import type { ReviewState, TopicId, VocabCard } from '../types';
import { SentenceXRay } from './SentenceXRay';

interface DeckViewProps {
  cards: VocabCard[];
  reviews: Record<string, ReviewState>;
  pinnedTopic: TopicId | null;
  onPinTopic: (topic: TopicId | null) => void;
  onPracticeCards: (cards: VocabCard[], label: string) => void;
  onAddCustomCard: (card: Omit<VocabCard, 'id' | 'isCustom'>) => void;
  onDeleteCustomCard: (cardId: string) => void;
}

export function DeckView({
  cards,
  reviews,
  pinnedTopic,
  onPinTopic,
  onPracticeCards,
  onAddCustomCard,
  onDeleteCustomCard,
}: DeckViewProps) {
  const [selectedTopic, setSelectedTopic] = useState<TopicId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  const [korean, setKorean] = useState('');
  const [english, setEnglish] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('noun');
  const [exampleKo, setExampleKo] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (selectedTopic !== 'all' && c.topic !== selectedTopic) return false;
      if (!q) return true;
      return (
        c.korean.toLowerCase().includes(q) ||
        c.english.toLowerCase().includes(q) ||
        c.exampleKo.toLowerCase().includes(q) ||
        c.exampleEn.toLowerCase().includes(q)
      );
    });
  }, [cards, selectedTopic, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!korean.trim() || !english.trim()) {
      setFormError('Korean word and English meaning are required.');
      return;
    }
    onAddCustomCard({
      korean: korean.trim(),
      english: english.trim(),
      topic: 'custom',
      partOfSpeech: partOfSpeech.trim() || 'word',
      exampleKo: exampleKo.trim(),
      exampleEn: exampleEn.trim(),
    });
    setKorean('');
    setEnglish('');
    setPartOfSpeech('noun');
    setExampleKo('');
    setExampleEn('');
    setFormError('');
    setShowAddForm(false);
    setSelectedTopic('custom');
  };

  return (
    <div className="animate-view mx-auto max-w-2xl space-y-5 px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Vocabulary Deck</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {cards.length} words across {TOPICS.filter((t) => t.id !== 'custom').length} topics
            {cards.some((c) => c.isCustom) ? ' + custom' : ''}
          </p>
        </div>
        <button
          id="btn-toggle-add-word"
          type="button"
          onClick={() => setShowAddForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-transform active:scale-95"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          <span>{showAddForm ? 'Close' : 'Add Word'}</span>
        </button>
      </header>

      {/* Add Custom Word Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Add custom word</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Korean (한글) *</span>
              <input
                type="text"
                value={korean}
                onChange={(e) => setKorean(e.target.value)}
                placeholder="예: 산책"
                className="font-kr w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--bg)',
                  color: 'var(--text)',
                }}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>English meaning *</span>
              <input
                type="text"
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
                placeholder="e.g. A walk / stroll"
                className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--bg)',
                  color: 'var(--text)',
                }}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Example sentence (Korean)</span>
              <input
                type="text"
                value={exampleKo}
                onChange={(e) => setExampleKo(e.target.value)}
                placeholder="저녁에 산책해요."
                className="font-kr w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--bg)',
                  color: 'var(--text)',
                }}
              />
            </label>
            <label className="space-y-1 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Example translation</span>
              <input
                type="text"
                value={exampleEn}
                onChange={(e) => setExampleEn(e.target.value)}
                placeholder="I take a walk in the evening."
                className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--bg)',
                  color: 'var(--text)',
                }}
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs sm:w-1/2">
            <span style={{ color: 'var(--text-secondary)' }}>Part of speech</span>
            <select
              value={partOfSpeech}
              onChange={(e) => setPartOfSpeech(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--bg)',
                color: 'var(--text)',
              }}
            >
              <option value="noun">noun</option>
              <option value="verb">verb</option>
              <option value="adjective">adjective</option>
              <option value="adverb">adverb</option>
              <option value="phrase">phrase</option>
              <option value="counter">counter</option>
            </select>
          </label>
          {formError && (
            <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-xl px-4 py-2 text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
            <button
              id="btn-save-custom-word"
              type="submit"
              className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Save Word
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
          style={{ color: 'var(--text-tertiary)' }}
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Korean or English..."
          className="surface-card w-full rounded-2xl py-3 pl-10 pr-4 text-sm focus:outline-none"
          style={{ color: 'var(--text)' }}
        />
      </div>

      {/* Topic Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedTopic('all')}
          className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor: selectedTopic === 'all' ? 'var(--accent)' : 'var(--surface-muted)',
            color: selectedTopic === 'all' ? '#ffffff' : 'var(--text-secondary)',
          }}
        >
          All ({cards.length})
        </button>
        {TOPICS.map((topic) => {
          const count = cards.filter((c) => c.topic === topic.id).length;
          if (topic.id === 'custom' && count === 0) return null;
          const active = selectedTopic === topic.id;
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => setSelectedTopic(topic.id)}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'var(--surface-muted)',
                color: active ? '#ffffff' : 'var(--text-secondary)',
              }}
            >
              {topic.label} <span className="opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Topic Actions */}
      {selectedTopic !== 'all' && selectedTopic !== 'custom' && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onPinTopic(pinnedTopic === selectedTopic ? null : selectedTopic)}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
            style={{
              borderColor: pinnedTopic === selectedTopic ? 'var(--accent)' : 'var(--border)',
              backgroundColor:
                pinnedTopic === selectedTopic ? 'var(--accent-soft)' : 'var(--surface)',
              color:
                pinnedTopic === selectedTopic ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            <Pin className="h-3.5 w-3.5" />
            <span>
              {pinnedTopic === selectedTopic ? 'Pinned for daily words ✓' : 'Pin topic for daily new words'}
            </span>
          </button>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const label = TOPICS.find((t) => t.id === selectedTopic)?.label ?? 'Topic';
                onPracticeCards(filtered.slice(0, 10), `${label} drill`);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text)',
              }}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Practice writing topic</span>
            </button>
          )}
        </div>
      )}

      {/* Card List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
            No words match your search.
          </div>
        ) : (
          filtered.map((card) => {
            const rev = reviews[card.id];
            const mastered = isCardMastered(rev);
            const isExpanded = expandedCardId === card.id;
            const conj = conjugatePredicate(card.korean, card.partOfSpeech);
            const wordPron = getPronunciationGuide(card.korean);
            const statusLabel = !rev
              ? 'New'
              : mastered
                ? `Mastered · ${formatIntervalLabel(rev.interval)}`
                : `Learning · ${formatIntervalLabel(rev.interval)}`;

            return (
              <div
                key={card.id}
                className="surface-card rounded-2xl p-4 space-y-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-kr text-lg font-semibold">{card.korean}</span>
                      {wordPron.hasShift && (
                        <span
                          className="font-kr rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}
                        >
                          [{wordPron.pronounced}]
                        </span>
                      )}
                      <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {card.english}
                      </span>
                    </div>
                    {card.exampleKo && (
                      <p className="font-kr text-xs leading-relaxed" style={{ color: 'var(--text-tertiary)' }}>
                        {card.exampleKo}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: mastered
                            ? 'var(--good-soft)'
                            : rev
                              ? 'var(--accent-soft)'
                              : 'var(--surface-muted)',
                          color: mastered
                            ? 'var(--good)'
                            : rev
                              ? 'var(--accent-text)'
                              : 'var(--text-tertiary)',
                        }}
                      >
                        {statusLabel}
                      </span>
                      <span className="text-[10px] uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
                        {card.partOfSpeech}
                      </span>
                      {(conj || card.exampleKo || wordPron.hasShift) && (
                        <button
                          type="button"
                          onClick={() => setExpandedCardId((cur) => (cur === card.id ? null : card.id))}
                          className="inline-flex items-center gap-0.5 text-[10px] font-semibold"
                          style={{ color: 'var(--accent-text)' }}
                        >
                          {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          <span>{isExpanded ? 'Hide' : 'X-Ray'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Play pronunciation for ${card.korean}`}
                      onClick={() => speakKorean(card.korean)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:opacity-80"
                      style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Play ${card.korean} slowly`}
                      onClick={() => speakKoreanSlow(card.korean)}
                      className="rounded-lg px-1.5 py-2 text-[10px] font-semibold transition-colors hover:opacity-80"
                      style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
                    >
                      0.6×
                    </button>
                    <button
                      type="button"
                      aria-label={`Practice writing ${card.korean}`}
                      title={`Practice writing ${card.korean}`}
                      onClick={() => onPracticeCards([card], card.korean)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:opacity-80"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                    >
                      <PenLine className="h-3.5 w-3.5" />
                    </button>
                    {card.isCustom && (
                      <button
                        type="button"
                        aria-label={`Delete ${card.korean}`}
                        onClick={() => onDeleteCustomCard(card.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:opacity-80"
                        style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div
                    className="border-t pt-3 space-y-3"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {conj && (
                      <div
                        className="rounded-xl p-3 space-y-1 text-xs"
                        style={{ backgroundColor: 'var(--bg)' }}
                      >
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          <span>
                            <span style={{ color: 'var(--text-tertiary)' }}>Polite: </span>
                            <span className="font-kr font-semibold">{conj.presentPolite}</span>
                          </span>
                          <span>
                            <span style={{ color: 'var(--text-tertiary)' }}>Past: </span>
                            <span className="font-kr font-semibold">{conj.pastPolite}</span>
                          </span>
                        </div>
                        <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                          {conj.ruleNote}
                        </p>
                      </div>
                    )}

                    {card.exampleKo && (
                      <div className="space-y-2">
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {card.exampleEn}
                        </p>
                        <SentenceXRay sentenceKo={card.exampleKo} targetCard={card} compact />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
