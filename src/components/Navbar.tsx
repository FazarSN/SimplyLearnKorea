import { Home, Layers, Settings } from 'lucide-react';
import type { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  hasPendingToday: boolean;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Today', icon: Home },
  { id: 'deck', label: 'Library', icon: Layers },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Navbar({ currentView, onNavigate, hasPendingToday }: NavbarProps) {
  const effectiveView: AppView =
    currentView === 'session' || currentView === 'quiz' ? 'home' : currentView;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t pb-safe backdrop-blur-md md:sticky md:top-0 md:bottom-auto md:border-t-0 md:border-b md:pb-0"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface) 88%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex max-w-2xl items-center justify-around px-3 py-2 md:justify-between md:py-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="hidden md:flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span
            className="font-kr flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            한
          </span>
          <span className="text-sm font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
            SimplyLearnKorea
          </span>
        </button>

        <div className="flex w-full items-center justify-around md:w-auto md:gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = effectiveView === item.id;
            const showDot = item.id === 'home' && hasPendingToday && !active;

            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="relative flex flex-col items-center gap-0.5 rounded-xl px-5 py-1.5 text-[11px] font-medium transition-colors md:flex-row md:gap-2 md:px-3.5 md:py-2 md:text-xs"
                style={{
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                <span>{item.label}</span>
                {showDot && (
                  <span
                    className="absolute right-3.5 top-1 h-2 w-2 rounded-full md:static md:h-1.5 md:w-1.5"
                    style={{ backgroundColor: 'var(--accent)' }}
                    aria-label="Today's lesson waiting"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
