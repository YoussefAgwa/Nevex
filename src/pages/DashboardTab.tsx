import React, { useMemo } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Lock,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { useMobileStore } from '../context/MobileStore';
import {
  formatMoney,
  isSameMonth,
  isSameWeek,
  toYmd,
} from '../lib/format';
import { StatusPill } from '../components/MobileUI';
import type { ScheduleView, TabKey } from '../types';

export function DashboardTab({
  onJumpTab,
  onOpenScheduleView,
  onRequestReveal,
}: {
  onJumpTab: (tab: TabKey) => void;
  onOpenScheduleView: (view: ScheduleView, date?: string) => void;
  onRequestReveal: () => void;
}) {
  const { state, setActiveBranchId, setPrivacyHidden } = useMobileStore();
  const today = useMemo(() => new Date(), []);
  const todayStr = toYmd(today);
  const hidden = state.privacy.hidden;

  const branchMatch = (bId: string) =>
    state.activeBranchId === 'ALL' || bId === state.activeBranchId;

  const stats = useMemo(() => {
    const patients = state.patients.filter((p) => branchMatch(p.branchId));
    const totalPatients = patients.length;
    const completedPatients = patients.filter((p) => p.latestStatus === 'COMPLETED').length;
    const completionPct =
      totalPatients > 0 ? Math.round((completedPatients / totalPatients) * 100) : 0;

    const schedule = state.schedule.filter((s) => branchMatch(s.branchId));
    const dailyItems = schedule.filter((s) => s.date === todayStr);
    const weeklyItems = schedule.filter((s) => isSameWeek(s.date, today));
    const monthlyItems = schedule.filter((s) => isSameMonth(s.date, today));

    const completedToday = dailyItems.filter((s) => s.status === 'COMPLETED').length;
    const nextUp = dailyItems
      .filter((s) => s.status !== 'COMPLETED' && s.status !== 'CANCELLED')
      .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];

    const revenues = state.revenues.filter(
      (r) => branchMatch(r.branchId) && isSameMonth(r.date, today)
    );
    const expenses = state.expenses.filter(
      (e) => branchMatch(e.branchId) && isSameMonth(e.date, today)
    );

    const monthRevenue = revenues.reduce((sum, r) => sum + r.amount, 0);
    const monthExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = monthRevenue - monthExpenses;
    const marginPct =
      monthRevenue > 0 ? Math.round((netProfit / monthRevenue) * 100) : 0;

    // Performance breakdown
    const allTasks = monthlyItems.flatMap((s) => s.whatToDo);
    const doneTasks = allTasks.filter((t) => t.done).length;
    const taskRate = allTasks.length > 0 ? Math.round((doneTasks / allTasks.length) * 100) : 100;
    const perfScore = Math.min(99, Math.round(completionPct * 0.4 + Math.max(0, marginPct) * 0.35 + taskRate * 0.25 + 15));

    // Last 7 days mini comparison chart
    const trend = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
      const ymd = toYmd(dt);
      const rev = state.revenues
        .filter((r) => branchMatch(r.branchId) && r.date === ymd)
        .reduce((a, b) => a + b.amount, 0);
      const exp = state.expenses
        .filter((e) => branchMatch(e.branchId) && e.date === ymd)
        .reduce((a, b) => a + b.amount, 0);
      return {
        label: dt.toLocaleDateString('en-US', { weekday: 'narrow' }),
        rev,
        exp,
      };
    });

    return {
      totalPatients,
      completedPatients,
      completionPct,
      dailyCount: dailyItems.length,
      weeklyCount: weeklyItems.length,
      monthlyCount: monthlyItems.length,
      completedToday,
      nextUp,
      monthRevenue,
      monthExpenses,
      netProfit,
      marginPct,
      taskRate,
      perfScore,
      trend,
    };
  }, [state, today, todayStr]);

  const handleTogglePrivacy = () => {
    if (hidden) {
      if (state.privacy.pinEnabled) onRequestReveal();
      else setPrivacyHidden(false);
    } else {
      setPrivacyHidden(true);
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Compact Dark Doctor Hero Header */}
      <div className="safe-pt rounded-b-3xl bg-slate-900 px-5 pb-5 text-white shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-widest text-teal-400">
              {today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
            <h1 className="mt-0.5 font-display text-xl font-extrabold tracking-tight">
              {state.doctorName}
            </h1>
            <p className="text-xs text-slate-400">{state.doctorTitle}</p>
          </div>
          <button
            type="button"
            onClick={handleTogglePrivacy}
            aria-label={hidden ? 'Show financial amounts' : 'Hide financial amounts'}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              hidden
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {hidden ? (
              state.privacy.pinEnabled ? <Lock className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Branch Selector Pills */}
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setActiveBranchId('ALL')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              state.activeBranchId === 'ALL'
                ? 'bg-teal-500 text-slate-950'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            All Branches
          </button>
          {state.branches.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setActiveBranchId(b.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                state.activeBranchId === b.id
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {b.shortName}
            </button>
          ))}
        </div>

        {/* Hero Financial Summary Card */}
        <button
          type="button"
          onClick={() => onJumpTab('finance')}
          className="mt-4 w-full rounded-2xl border border-slate-700/80 bg-gradient-to-br from-teal-900/60 via-slate-800/90 to-slate-800 p-4 text-left transition-transform active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-teal-300">
              Monthly Net Position
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              <TrendingUp className="h-3 w-3" />
              {hidden ? '••%' : `${stats.marginPct}% margin`}
            </span>
          </div>
          <div className="tabular-nums mt-1 font-display text-2xl font-extrabold tracking-tight text-white">
            {formatMoney(stats.netProfit, hidden)}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-700/80 pt-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
                <ArrowUpRight className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Revenue</div>
                <div className="tabular-nums text-xs font-bold text-white">
                  {formatMoney(stats.monthRevenue, hidden)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300">
                <ArrowDownRight className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Expenses</div>
                <div className="tabular-nums text-xs font-bold text-white">
                  {formatMoney(stats.monthExpenses, hidden)}
                </div>
              </div>
            </div>
          </div>
        </button>
      </div>

      <div className="space-y-4 px-4">
        {/* Daily / Weekly / Monthly Schedule Strip */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Schedule Overview
            </h2>
            <button
              type="button"
              onClick={() => onOpenScheduleView('daily', todayStr)}
              className="inline-flex items-center text-xs font-semibold text-teal-700 cursor-pointer"
            >
              Open <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                ['daily', 'Daily', stats.dailyCount, `${stats.completedToday} done`],
                ['weekly', 'Weekly', stats.weeklyCount, 'This week'],
                ['monthly', 'Monthly', stats.monthlyCount, 'This month'],
              ] as const
            ).map(([view, label, count, sub]) => (
              <button
                key={view}
                type="button"
                onClick={() => onOpenScheduleView(view, todayStr)}
                className="rounded-2xl border border-slate-200/90 bg-white p-3 text-left shadow-xs transition-transform active:scale-95 cursor-pointer"
              >
                <div className="flex items-center justify-between text-teal-700">
                  <CalendarDays className="h-4 w-4" />
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                </div>
                <div className="tabular-nums mt-2 font-display text-xl font-extrabold text-slate-900">
                  {count}
                </div>
                <div className="text-[11px] font-bold text-slate-700">{label}</div>
                <div className="text-[10px] text-slate-400">{sub}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Next Up Highlight */}
        {stats.nextUp && (
          <button
            type="button"
            onClick={() => onOpenScheduleView('daily', todayStr)}
            className="flex w-full items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-left active:scale-[0.99] cursor-pointer"
          >
            <div className="flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-teal-700 text-white">
              <Clock className="mb-0.5 h-3 w-3 opacity-80" />
              <span className="tabular-nums font-mono text-xs font-bold">
                {stats.nextUp.startTime}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-teal-700">
                  Next Up Today
                </span>
                <StatusPill status={stats.nextUp.status} />
              </div>
              <div className="mt-0.5 truncate text-sm font-bold text-slate-900">
                {stats.nextUp.title}
              </div>
              <div className="truncate text-[11px] text-slate-600">
                {stats.nextUp.patientName ? `${stats.nextUp.patientName} • ` : ''}
                {stats.nextUp.room}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-teal-700" />
          </button>
        )}

        {/* Patients & Completed Appointments */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Clinic &amp; Patients
            </h2>
            <button
              type="button"
              onClick={() => onJumpTab('patients')}
              className="inline-flex items-center text-xs font-semibold text-teal-700 cursor-pointer"
            >
              View All <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onJumpTab('patients')}
              className="rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-xs active:scale-95 cursor-pointer"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <Users className="h-4 w-4" />
              </div>
              <div className="tabular-nums mt-2.5 font-display text-2xl font-extrabold text-slate-900">
                {stats.totalPatients}
              </div>
              <div className="text-xs font-semibold text-slate-700">Total Patients</div>
              <div className="text-[10px] text-slate-400">Active clinic files</div>
            </button>
            <button
              type="button"
              onClick={() => onJumpTab('patients')}
              className="rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-xs active:scale-95 cursor-pointer"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div className="tabular-nums mt-2.5 font-display text-2xl font-extrabold text-slate-900">
                {stats.completedPatients}
              </div>
              <div className="text-xs font-semibold text-slate-700">Completed Visits</div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${stats.completionPct}%` }}
                />
              </div>
            </button>
          </div>
        </section>

        {/* Overall Clinic Performance */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-teal-700" />
                <h2 className="text-sm font-bold text-slate-900">Overall Clinic Performance</h2>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                7-day revenue vs expenses &amp; operational score
              </p>
            </div>
            <div className="rounded-xl bg-teal-50 px-2.5 py-1 text-center">
              <div className="tabular-nums font-display text-base font-extrabold text-teal-800">
                {stats.perfScore}
              </div>
              <div className="text-[9px] font-bold uppercase text-teal-600">Score</div>
            </div>
          </div>

          <div className={`mt-3 h-36 w-full transition ${hidden ? 'blur-md select-none pointer-events-none' : ''}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.trend} barGap={2}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: number) => `${Math.round(value).toLocaleString()} EGP`}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 11 }}
                />
                <Bar dataKey="rev" name="Revenue" fill="#0f766e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="exp" name="Expenses" fill="#fb7185" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {hidden && (
            <p className="mt-1 text-center text-[11px] font-medium text-amber-700">
              Financial chart hidden by privacy mode
            </p>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
            <div>
              <div className="tabular-nums text-xs font-bold text-slate-900">{stats.completionPct}%</div>
              <div className="text-[10px] text-slate-400">Completion</div>
            </div>
            <div>
              <div className="tabular-nums text-xs font-bold text-slate-900">{stats.taskRate}%</div>
              <div className="text-[10px] text-slate-400">Tasks Done</div>
            </div>
            <div>
              <div className="tabular-nums text-xs font-bold text-slate-900">
                {hidden ? '••%' : `${stats.marginPct}%`}
              </div>
              <div className="text-[10px] text-slate-400">Net Margin</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
