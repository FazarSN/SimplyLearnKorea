import type { HeatmapDay } from '../lib/storage';

interface HeatmapProps {
  days: HeatmapDay[];
}

const LEVEL_COLORS: Record<HeatmapDay['level'], string> = {
  0: 'var(--heat-0)',
  1: 'var(--heat-1)',
  2: 'var(--heat-2)',
  3: 'var(--heat-3)',
  4: 'var(--heat-4)',
};

function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function Heatmap({ days }: HeatmapProps) {
  // Group into columns of 7 days (13 weeks = 91 days)
  const weeks: HeatmapDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-medium tracking-wide uppercase" style={{ color: 'var(--text-secondary)' }}>
          Last 90 Days
        </h2>
        <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="inline-block h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: LEVEL_COLORS[lvl as HeatmapDay['level']] }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="grid grid-flow-col gap-1.5 w-fit min-w-full justify-between" role="img" aria-label="90-day study activity heatmap">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-1.5">
              {week.map((day) => {
                const label = `${formatDateLabel(day.date)}: ${day.count} ${day.count === 1 ? 'review' : 'reviews'}`;
                return (
                  <div
                    key={day.date}
                    title={label}
                    aria-label={label}
                    className="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-[4px] transition-transform duration-150 hover:scale-110"
                    style={{
                      backgroundColor: LEVEL_COLORS[day.level],
                      outline: day.isToday ? '1.5px solid var(--accent)' : 'none',
                      outlineOffset: '1px',
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
