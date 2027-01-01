import { useRef, useState } from 'react';
import { Download, Monitor, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { exportBackupJson, parseBackupJson } from '../lib/storage';
import type { AppSettings, AppState } from '../types';

interface SettingsViewProps {
  state: AppState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportState: (nextState: AppState) => void;
  onResetProgress: () => void;
}

const THEME_OPTIONS: { id: AppSettings['theme']; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export function SettingsView({
  state,
  onUpdateSettings,
  onImportState,
  onResetProgress,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = exportBackupJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `simply-learn-korea-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'ok', text: 'Backup downloaded.' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBackupJson(String(reader.result ?? ''));
        onImportState(parsed);
        setStatusMessage({ type: 'ok', text: 'Progress restored from backup.' });
      } catch (err) {
        setStatusMessage({
          type: 'err',
          text: err instanceof Error ? err.message : 'Could not read backup file.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="animate-view mx-auto max-w-2xl space-y-5 px-4 pt-safe pb-24 md:pt-8 md:pb-12">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Tune your daily habit and back up your progress.
        </p>
      </header>

      {/* Daily Goal */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">New words per day</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Due SRS reviews are always included automatically.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease daily new words"
              onClick={() =>
                onUpdateSettings({ dailyNewGoal: Math.max(1, state.settings.dailyNewGoal - 1) })
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg text-base font-semibold"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
            >
              −
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums">
              {state.settings.dailyNewGoal}
            </span>
            <button
              type="button"
              aria-label="Increase daily new words"
              onClick={() =>
                onUpdateSettings({ dailyNewGoal: Math.min(30, state.settings.dailyNewGoal + 1) })
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg text-base font-semibold"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
            >
              +
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[1, 3, 5, 10].map((preset) => {
            const active = state.settings.dailyNewGoal === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onUpdateSettings({ dailyNewGoal: preset })}
                className="rounded-full px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--surface-muted)',
                  color: active ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                {preset} / day
              </button>
            );
          })}
        </div>
      </section>

      {/* Learning Path & Daily Test */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="space-y-2.5">
          <div>
            <h2 className="text-sm font-semibold">Learning Path</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Spiral Path mixes greetings, verbs, food, and adjectives early so you build sentences faster.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'spiral', label: 'Spiral Path' },
                { id: 'topic', label: 'Topic Order' },
              ] as const
            ).map((opt) => {
              const active = state.settings.curriculumOrder === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`btn-order-${opt.id}`}
                  type="button"
                  onClick={() => onUpdateSettings({ curriculumOrder: opt.id })}
                  className="rounded-xl border py-2.5 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: active ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {state.settings.pinnedTopic && (
            <div
              className="flex items-center justify-between rounded-xl px-3 py-2 text-xs"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text-secondary)' }}
            >
              <span>
                Pinned topic: <strong style={{ color: 'var(--text)' }}>{state.settings.pinnedTopic}</strong>
              </span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ pinnedTopic: null })}
                className="font-semibold"
                style={{ color: 'var(--accent-text)' }}
              >
                Clear pin
              </button>
            </div>
          )}
        </div>

        <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="block text-sm font-medium">Sentence cloze in written test (Step 3)</span>
              <span className="block text-xs" style={{ color: 'var(--text-secondary)' }}>
                Adds a fill-in-the-blank sentence prompt after memory recall.
              </span>
            </div>
            <input
              type="checkbox"
              checked={state.settings.includeClozeInWrittenTest}
              onChange={(e) => onUpdateSettings({ includeClozeInWrittenTest: e.target.checked })}
              className="h-4 w-4 accent-[#0f766e]"
            />
          </label>
        </div>
      </section>

      {/* Appearance & Study Preferences */}
      <section className="surface-card rounded-2xl p-5 space-y-5">
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold">Theme</h2>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = state.settings.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: opt.id })}
                  className="flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: active ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t pt-4 space-y-3" style={{ borderColor: 'var(--border)' }}>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="block text-sm font-medium">Auto-play Korean audio</span>
              <span className="block text-xs" style={{ color: 'var(--text-secondary)' }}>
                Pronounce each new card automatically when shown.
              </span>
            </div>
            <input
              type="checkbox"
              checked={state.settings.autoPlayAudio}
              onChange={(e) => onUpdateSettings({ autoPlayAudio: e.target.checked })}
              className="h-4 w-4 accent-[#0f766e]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="block text-sm font-medium">Show example sentence on front</span>
              <span className="block text-xs" style={{ color: 'var(--text-secondary)' }}>
                Helpful for reading words in context before flipping.
              </span>
            </div>
            <input
              type="checkbox"
              checked={state.settings.showExampleOnFront}
              onChange={(e) => onUpdateSettings({ showExampleOnFront: e.target.checked })}
              className="h-4 w-4 accent-[#0f766e]"
            />
          </label>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold">Backup & Restore</h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            All progress is stored locally on this device. Export JSON anytime to keep a backup or move to another device.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            id="btn-export-backup"
            type="button"
            onClick={handleExport}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface-muted)',
              color: 'var(--text)',
            }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON Backup</span>
          </button>

          <button
            id="btn-import-backup"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text)',
            }}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {statusMessage && (
          <p
            className="text-xs font-medium"
            style={{ color: statusMessage.type === 'ok' ? 'var(--good)' : 'var(--danger)' }}
          >
            {statusMessage.text}
          </p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="surface-card rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Reset progress</h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Clears review history, streak, and heatmap. Keeps custom words.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
            <button
              id="btn-confirm-reset"
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
                setStatusMessage({ type: 'ok', text: 'Progress reset.' });
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--danger)' }}
            >
              Confirm
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </section>

      <footer className="pt-2 text-center text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
        SimplyLearnKorea · Offline-first PWA · No romanization by default
      </footer>
    </div>
  );
}
