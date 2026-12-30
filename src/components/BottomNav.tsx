import React from 'react';
import { CalendarDays, LayoutDashboard, Users, Wallet } from 'lucide-react';
import type { TabKey } from '../types';

const TABS: Array<{
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'schedule', label: 'Schedule', icon: CalendarDays },
  { key: 'patients', label: 'Patients', icon: Users },
  { key: 'finance', label: 'Finance', icon: Wallet },
];

export function BottomNav({
  active,
  onChange,
  badgeCounts,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  badgeCounts?: Partial<Record<TabKey, number>>;
}) {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="safe-pb sticky bottom-0 z-40 shrink-0 border-t border-slate-200/90 bg-white/95 px-2 pt-2 backdrop-blur-md"
    >
      <div className="grid grid-cols-4 gap-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.key;
          const badge = badgeCounts?.[tab.key];
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition-colors cursor-pointer ${
                isActive ? 'text-teal-700' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <div
                className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-teal-50 text-teal-700' : 'bg-transparent'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                {badge !== undefined && badge > 0 && (
                  <span className="absolute right-1.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] leading-none ${isActive ? 'font-bold text-teal-800' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
