import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  PenLine,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { HeatmapDay } from '../lib/storage';
import type { DailyPlan, LessonKind } from '../types';
import { Heatmap } from './Heatmap';

interface HomeViewProps {
  plan: DailyPlan;
  streak: number;
  longestStreak: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  masteredWordsCount: number;
  totalWordsCount: number;
  learnedWordsCount: number;
  learnedConceptsCount: number;
  heatmapDays: HeatmapDay[];
  hasMoreLessons: boolean;
  onStartSession: () => void;
  onStartQuiz: () => void;
  onPracticeWritingAgain: () => void;
  onRestartTodayLesson: () => void;
  onAddBonusLesson: () => void;
}

const BADGE_META: Record<LessonKind, { label: string; bg: string; color: string }> = {
  word: { label: 'New Word', bg: 'var(--accent-soft)', color: 'var(--accent-text)' },
  grammar: { label: 'Grammar Lesson', bg: 'var(--easy-soft)', color: 'var(--easy)' },
  immersive: { label: 'Mini-Dialogue', bg: 'var(--amber-soft)', color: 'var(--amber)' },
  real_korean: { label: 'Real Korean', bg: 'var(--good-soft)', color: 'var(--good)' },
};

export function HomeView({
  plan,
  streak,
  longestStreak,
  completedLessonsCount,
  totalLessonsCount,
  masteredWordsCount,
  totalWordsCount,
  learnedWordsCount,
  learnedConceptsCount,
  heatmapDays,
  hasMoreLessons,
  onStartSession,
  onStartQuiz,
  onPracticeWritingAgain,
  onRestartTodayLesson,
  onAddBonusLesson,
}: HomeViewProps) {
  const dueCount = plan.dueCards.length;
  const newLessonCount = plan.newLessons.length;
  const pendingWriteCount = plan.writtenPendingTargets.length;
  const nextLesson = plan.newLessons[0];

  const isComplete = dueCount === 0 && newLessonCount === 0 && pendingWriteCount === 0;
  const isWriteOnly = dueCount === 0 && newLessonCount === 0 && pendingWriteCount > 0;
  const canReplayToday =
    plan.studiedLessonsToday.length > 0 || plan.writtenTotalToday > 0;

  // Calm, crystal-clear headline & badge describing today's ONE lesson
  let badge = { label: 'Daily Lesson', bg: 'var(--accent-soft)', color: 'var(--accent-text)' };
  let headline = 'All done for today';
  let subtitle = 'Great consistency. See you tomorrow!';
  let ctaLabel = "Start Today's Lesson";

  if (isComplete) {
    badge = { label: 'Day Complete', bg: 'var(--good-soft)', color: 'var(--good)' };
  } else if (isWriteOnly) {
    badge = { label: 'Final Step', bg: 'var(--amber-soft)', color: 'var(--amber)' };
    headline = 'Finish your written check';
    subtitle = 'Write today’s Korean twice: first with example, then without.';
    ctaLabel = 'Finish Written Test';
  } else if (nextLesson) {
    badge = BADGE_META[nextLesson.kind];
    if (nextLesson.kind === 'word') {
      headline = newLessonCount > 1 ? `${newLessonCount} new words today` : "Today's new word";
    } else {
      headline = nextLesson.title;
    }
    const parts: string[] = [];
    if (dueCount > 0) {
      parts.push(`${dueCount} quick ${dueCount === 1 ? 'review' : 'reviews'}`);
    }
    if (newLessonCount > 1) {
      parts.push(`${newLessonCount} lessons`);
    } else {
      parts.push(`1 ${badge.label.toLowerCase()}`);
    }
    parts.push('2-step writing');
    subtitle = parts.join(' → ');
  } else if (dueCount > 0) {
    badge = { label: 'Review & Write', bg: 'var(--accent-soft)', color: 'var(--accent-text)' };
    headline = `${dueCount} ${dueCount === 1 ? 'word' : 'words'} to review`;
    subtitle = 'Review due words → 2-step writing check';
    ctaLabel = 'Start Review';
  }

  return (
    <div className="animate-view mx-auto max-w-2xl space-y-6 px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      {/* Mobile Header */}
      <header className="flex items-center justify-between md:hidden">
        <div className="flex items-center gap-2.5">
          <span
            className="font-kr flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            한
          </span>
          <span className="text-base font-semibold tracking-tight">SimplyLearnKorea</span>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
          style={{
            backgroundColor: streak > 0 ? 'var(--amber-soft)' : 'var(--surface-muted)',
            color: streak > 0 ? 'var(--amber)' : 'var(--text-secondary)',
          }}
        >
          <Flame className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>{streak}d</span>
        </div>
      </header>

      {/* Single Calm Hero Card */}
      <section className="surface-card rounded-3xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5">
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold"
              style={{ backgroundColor: badge.bg, color: badge.color }}
            >
              {badge.label}
            </span>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {headline}
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {subtitle}
            </p>
          </div>

          <div
            className="hidden md:flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: streak > 0 ? 'var(--amber-soft)' : 'var(--surface-muted)',
              color: streak > 0 ? 'var(--amber)' : 'var(--text-secondary)',
            }}
            title={`Longest streak: ${longestStreak} days`}
          >
            <Flame className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>{streak} day streak</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          {isComplete ? (
            <>
              <div
                className="flex flex-1 items-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-medium"
                style={{ backgroundColor: 'var(--good-soft)', color: 'var(--good)' }}
              >
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
                <span>Nice habit. See you tomorrow!</span>
              </div>
              {hasMoreLessons && (
                <button
                  id="btn-bonus-lesson"
                  type="button"
                  onClick={onAddBonusLesson}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border px-5 py-3.5 text-sm font-semibold transition-colors hover:opacity-90"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface-muted)',
                    color: 'var(--text)',
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>+1 bonus lesson</span>
                </button>
              )}
            </>
          ) : (
            <button
              id="btn-start-today"
              type="button"
              onClick={onStartSession}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-semibold text-white transition-all active:scale-[0.99] sm:w-auto sm:min-w-[240px]"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {isWriteOnly ? <PenLine className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              <span>{ctaLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}
        </div>

        {/* Quiet 2-button replay strip once today has started */}
        {canReplayToday && (
          <div
            className="mt-5 flex flex-wrap items-center gap-2 border-t pt-4"
            style={{ borderColor: 'var(--border)' }}
          >
            <button
              id="btn-practice-writing-again"
              type="button"
              onClick={onPracticeWritingAgain}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Practice writing again</span>
            </button>
            <button
              id="btn-restart-today"
              type="button"
              onClick={onRestartTodayLesson}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart today&apos;s lesson</span>
            </button>
          </div>
        )}
      </section>

      {/* 3 Minimal Stat Tiles */}
      <section className="grid grid-cols-3 gap-3">
        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
            Streak
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {streak}
            <span className="ml-1 text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
              {streak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
            Best {longestStreak}d
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
            Lessons
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {completedLessonsCount}
            <span className="text-sm font-normal" style={{ color: 'var(--text-tertiary)' }}>
              /{totalLessonsCount}
            </span>
          </p>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
            {plan.lessonsDoneToday} today
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>
            Mastered
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {masteredWordsCount}
            <span className="text-sm font-normal" style={{ color: 'var(--text-tertiary)' }}>
              /{totalWordsCount}
            </span>
          </p>
          <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
            words
          </p>
        </div>
      </section>

      {/* Quiet Optional 10-Question Checkup */}
      <button
        id="btn-start-quiz"
        type="button"
        onClick={onStartQuiz}
        className="surface-card flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left transition-colors hover:opacity-95"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
          >
            <ClipboardCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">10-question checkup test</p>
            <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
              {learnedWordsCount + learnedConceptsCount > 0
                ? `Listen, read, translate & write · ${learnedWordsCount} words learned`
                : 'Finish your first lesson to unlock your checkup'}
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
      </button>

      {/* 90-Day Heatmap */}
      <section className="surface-card rounded-2xl p-5">
        <Heatmap days={heatmapDays} />
      </section>
    </div>
  );
}
