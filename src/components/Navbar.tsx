import { BookOpen, Compass, Home, Layers, Settings } from 'lucide-react';
import type { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  queueCount: number;
  hasNewImmerse?: boolean;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Today', icon: Home },
  { id: 'study', label: 'Study', icon: BookOpen },
  { id: 'immerse', label: 'Immerse', icon: Compass },
  { id: 'deck', label: 'Deck', icon: Layers },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Navbar({
  currentView,
  onNavigate,
  queueCount,
  hasNewImmerse = false,
}: NavbarProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t pb-safe backdrop-blur-md md:sticky md:top-0 md:bottom-auto md:border-t-0 md:border-b md:pb-0"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface) 88%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex max-w-2xl items-center justify-around px-2 py-2 md:justify-between md:px-3 md:py-3">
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
            const active = currentView === item.id;
            const showStudyDot = item.id === 'study' && queueCount > 0 && !active;
            const showImmerseDot = item.id === 'immerse' && hasNewImmerse && !active;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] sm:text-[11px] font-medium transition-colors md:flex-row md:gap-2 md:px-3 md:py-2 md:text-xs"
                style={{
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                <span>{item.label}</span>
                {showStudyDot && (
                  <span
                    className="absolute right-2 top-1 h-2 w-2 rounded-full md:static md:h-1.5 md:w-1.5"
                    style={{ backgroundColor: 'var(--accent)' }}
                    aria-label={`${queueCount} cards due`}
                  />
                )}
                {showImmerseDot && (
                  <span
                    className="absolute right-2 top-1 h-2 w-2 rounded-full md:static md:h-1.5 md:w-1.5"
                    style={{ backgroundColor: 'var(--amber)' }}
                    aria-label="New immersion content unlocked"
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
