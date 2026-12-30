import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Square,
  User,
} from 'lucide-react';
import { useMobileStore } from '../context/MobileStore';
import {
  addDays,
  formatMonthYear,
  formatShortDate,
  getMonthGrid,
  getWeekDays,
  parseYmd,
  toYmd,
} from '../lib/format';
import {
  BottomSheet,
  KindBadge,
  mobileInputCls,
  StatusPill,
} from '../components/MobileUI';
import type { ActivityKind, AppointmentStatus, ScheduleItem, ScheduleView } from '../types';

const STATUS_OPTIONS: AppointmentStatus[] = [
  'SCHEDULED',
  'CHECKED_IN',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

export function ScheduleTab({
  view,
  onChangeView,
  selectedDate,
  onSelectDate,
  onOpenPatient,
}: {
  view: ScheduleView;
  onChangeView: (v: ScheduleView) => void;
  selectedDate: string;
  onSelectDate: (ymd: string) => void;
  onOpenPatient: (patientId: string) => void;
}) {
  const {
    state,
    toggleChecklistItem,
    updateScheduleStatus,
    addScheduleItem,
  } = useMobileStore();

  const todayStr = toYmd(new Date());
  const selectedDt = useMemo(() => parseYmd(selectedDate), [selectedDate]);
  const [monthCursor, setMonthCursor] = useState({
    year: selectedDt.getFullYear(),
    month: selectedDt.getMonth(),
  });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add item form
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<ActivityKind>('TASK');
  const [newStart, setNewStart] = useState('14:00');
  const [newEnd, setNewEnd] = useState('14:30');
  const [newRoom, setNewRoom] = useState('Exam Room 1');
  const [newDesc, setNewDesc] = useState('');
  const [newTaskText, setNewTaskText] = useState('');
  const [newPatientId, setNewPatientId] = useState('');

  const filteredSchedule = useMemo(
    () =>
      state.schedule
        .filter((s) => state.activeBranchId === 'ALL' || s.branchId === state.activeBranchId)
        .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)),
    [state.schedule, state.activeBranchId]
  );

  const dayItems = useMemo(
    () => filteredSchedule.filter((s) => s.date === selectedDate),
    [filteredSchedule, selectedDate]
  );

  const weekDays = useMemo(() => getWeekDays(selectedDt), [selectedDt]);
  const monthGrid = useMemo(
    () => getMonthGrid(monthCursor.year, monthCursor.month),
    [monthCursor]
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const s of filteredSchedule) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return map;
  }, [filteredSchedule]);

  const handleOpenDayFromOverview = (ymd: string) => {
    onSelectDate(ymd);
    onChangeView('daily');
  };

  const shiftMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const pat = state.patients.find((p) => p.id === newPatientId);
    const branchId =
      state.activeBranchId !== 'ALL'
        ? state.activeBranchId
        : pat?.branchId || state.branches[0].id;

    addScheduleItem({
      date: selectedDate,
      startTime: newStart,
      endTime: newEnd,
      title: newTitle.trim(),
      kind: newKind,
      branchId,
      room: newRoom.trim() || 'Clinic',
      patientId: pat?.id,
      patientName: pat?.fullName,
      status: 'SCHEDULED',
      priority: 'NORMAL',
      description: newDesc.trim() || 'Scheduled directly from Doctor Mobile.',
      whatToDo: newTaskText.trim()
        ? newTaskText
            .split(',')
            .map((t, i) => ({ id: `chk_${Date.now()}_${i}`, text: t.trim(), done: false }))
            .filter((t) => t.text.length > 0)
        : [{ id: `chk_${Date.now()}`, text: 'Complete scheduled activity', done: false }],
    });

    setNewTitle('');
    setNewDesc('');
    setNewTaskText('');
    setNewPatientId('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header + 3-Way Segmented Switcher */}
      <div className="safe-pt sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 pb-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-extrabold text-slate-900">
              Schedule Management
            </h1>
            <p className="text-[11px] text-slate-500">
              {view === 'daily'
                ? formatShortDate(selectedDate)
                : view === 'weekly'
                  ? `Week of ${weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                  : formatMonthYear(monthCursor.year, monthCursor.month)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
          {(['daily', 'weekly', 'monthly'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onChangeView(v)}
              className={`rounded-lg py-1.5 text-xs font-bold capitalize transition-all cursor-pointer ${
                view === v
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4">
        {/* ================= DAILY VIEW ================= */}
        {view === 'daily' && (
          <div className="space-y-4">
            {/* Horizontal Quick Date Strip */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {Array.from({ length: 11 }, (_, i) => addDays(new Date(), i - 2)).map((dt) => {
                const ymd = toYmd(dt);
                const count = itemsByDate.get(ymd)?.length ?? 0;
                const isSel = ymd === selectedDate;
                const isToday = ymd === todayStr;
                return (
                  <button
                    key={ymd}
                    type="button"
                    onClick={() => onSelectDate(ymd)}
                    className={`flex w-12 shrink-0 flex-col items-center rounded-2xl border py-2 transition-all cursor-pointer ${
                      isSel
                        ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                        : isToday
                          ? 'border-teal-300 bg-teal-50 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <span className="text-[10px] font-medium uppercase opacity-75">
                      {dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2)}
                    </span>
                    <span className="tabular-nums mt-0.5 font-display text-sm font-extrabold">
                      {dt.getDate()}
                    </span>
                    <span
                      className={`mt-1 h-1.5 w-1.5 rounded-full ${
                        count === 0
                          ? 'bg-transparent'
                          : isSel
                            ? 'bg-teal-200'
                            : 'bg-teal-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Day Summary Banner */}
            <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-white">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-400">
                  Full Day Plan
                </div>
                <div className="text-sm font-bold">{formatShortDate(selectedDate)}</div>
              </div>
              <div className="flex gap-4 text-center">
                <div>
                  <div className="tabular-nums font-display text-base font-extrabold">{dayItems.length}</div>
                  <div className="text-[9px] text-slate-400">Activities</div>
                </div>
                <div>
                  <div className="tabular-nums font-display text-base font-extrabold text-emerald-400">
                    {dayItems.filter((i) => i.status === 'COMPLETED').length}
                  </div>
                  <div className="text-[9px] text-slate-400">Done</div>
                </div>
              </div>
            </div>

            {/* Detailed Timeline of Activities & Appointments */}
            {dayItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">No activities scheduled</p>
                <p className="mt-1 text-xs text-slate-400">
                  Tap "+ Add" to schedule an appointment, surgery, or task for this day.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {dayItems.map((item) => {
                  const isOpen = expandedId === item.id || dayItems.length <= 2;
                  const doneCount = item.whatToDo.filter((c) => c.done).length;
                  const totalTasks = item.whatToDo.length;

                  return (
                    <div
                      key={item.id}
                      className={`overflow-hidden rounded-2xl border bg-white shadow-xs transition-all ${
                        item.priority === 'URGENT'
                          ? 'border-rose-200 ring-1 ring-rose-100'
                          : 'border-slate-200/90'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                        className="flex w-full items-start gap-3 p-3.5 text-left cursor-pointer"
                      >
                        {/* Exact Time Column */}
                        <div className="w-14 shrink-0 border-r border-slate-100 pr-2.5 text-right">
                          <div className="tabular-nums font-mono text-xs font-bold text-slate-900">
                            {item.startTime}
                          </div>
                          <div className="tabular-nums mt-0.5 font-mono text-[10px] text-slate-400">
                            {item.endTime}
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <KindBadge kind={item.kind} />
                            <StatusPill status={item.status} />
                            {item.priority === 'URGENT' && (
                              <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                URGENT
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                            {item.title}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-slate-400" /> {item.room}
                            </span>
                            {totalTasks > 0 && (
                              <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                                <Clock className="h-3 w-3" /> {doneCount}/{totalTasks} tasks
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Expanded Full Details & "What Needs To Be Done" */}
                      {isOpen && (
                        <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                          <p className="text-xs leading-relaxed text-slate-600">{item.description}</p>

                          {item.patientId && item.patientName && (
                            <button
                              type="button"
                              onClick={() => onOpenPatient(item.patientId!)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 cursor-pointer"
                            >
                              <User className="h-3.5 w-3.5" /> Open {item.patientName} Profile
                            </button>
                          )}

                          {/* Action Checklist */}
                          <div>
                            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              What Needs To Be Done ({item.startTime} – {item.endTime})
                            </div>
                            <ul className="space-y-1.5">
                              {item.whatToDo.map((chk) => (
                                <li key={chk.id}>
                                  <button
                                    type="button"
                                    onClick={() => toggleChecklistItem(item.id, chk.id)}
                                    className="flex w-full items-start gap-2 rounded-xl bg-white px-3 py-2 text-left text-xs ring-1 ring-slate-200/80 cursor-pointer"
                                  >
                                    {chk.done ? (
                                      <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                    ) : (
                                      <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                                    )}
                                    <span
                                      className={
                                        chk.done
                                          ? 'text-slate-400 line-through'
                                          : 'font-medium text-slate-800'
                                      }
                                    >
                                      {chk.text}
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Quick Status Switcher */}
                          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pt-1">
                            {STATUS_OPTIONS.map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => updateScheduleStatus(item.id, st)}
                                className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                                  item.status === st
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white text-slate-500 ring-1 ring-slate-200'
                                }`}
                              >
                                {st.replace('_', ' ')}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= WEEKLY VIEW ================= */}
        {view === 'weekly' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onSelectDate(toYmd(addDays(selectedDt, -7)))}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-bold text-slate-800">
                {weekDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} —{' '}
                {weekDays[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
              <button
                type="button"
                onClick={() => onSelectDate(toYmd(addDays(selectedDt, 7)))}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {weekDays.map((dt) => {
              const ymd = toYmd(dt);
              const items = itemsByDate.get(ymd) ?? [];
              const isToday = ymd === todayStr;
              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => handleOpenDayFromOverview(ymd)}
                  className={`flex w-full items-start gap-3 rounded-2xl border bg-white p-3.5 text-left shadow-xs active:scale-[0.99] cursor-pointer ${
                    isToday ? 'border-teal-400 ring-1 ring-teal-200' : 'border-slate-200/90'
                  }`}
                >
                  <div
                    className={`flex w-12 shrink-0 flex-col items-center rounded-xl py-2 ${
                      isToday ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase">
                      {dt.toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <span className="tabular-nums font-display text-lg font-extrabold leading-tight">
                      {dt.getDate()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        {items.length} {items.length === 1 ? 'item' : 'items'}
                      </span>
                      <span className="text-[10px] font-semibold text-teal-700">
                        View day →
                      </span>
                    </div>
                    {items.length === 0 ? (
                      <p className="mt-1 text-[11px] text-slate-400">Open schedule</p>
                    ) : (
                      <div className="mt-1.5 space-y-1">
                        {items.slice(0, 3).map((it) => (
                          <div key={it.id} className="flex items-center gap-2 text-[11px] text-slate-600">
                            <span className="tabular-nums font-mono text-[10px] font-semibold text-teal-700">
                              {it.startTime}
                            </span>
                            <span className="truncate">{it.title}</span>
                          </div>
                        ))}
                        {items.length > 3 && (
                          <div className="text-[10px] font-semibold text-slate-400">
                            +{items.length - 3} more activities
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ================= MONTHLY VIEW ================= */}
        {view === 'monthly' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="text-center">
                  <div className="font-display text-sm font-bold text-slate-900">
                    {formatMonthYear(monthCursor.year, monthCursor.month)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-bold uppercase text-slate-400">
                {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {monthGrid.map(({ date, inMonth }) => {
                  const ymd = toYmd(date);
                  const items = itemsByDate.get(ymd) ?? [];
                  const isSel = ymd === selectedDate;
                  const isToday = ymd === todayStr;
                  const hasSurgery = items.some((i) => i.kind === 'SURGERY');
                  return (
                    <button
                      key={ymd}
                      type="button"
                      onClick={() => onSelectDate(ymd)}
                      className={`flex h-11 flex-col items-center justify-center rounded-xl text-xs transition-all cursor-pointer ${
                        isSel
                          ? 'bg-teal-700 font-bold text-white shadow-xs'
                          : isToday
                            ? 'bg-teal-50 font-bold text-teal-800 ring-1 ring-teal-300'
                            : inMonth
                              ? 'text-slate-800 hover:bg-slate-50'
                              : 'text-slate-300'
                      }`}
                    >
                      <span className="tabular-nums leading-none">{date.getDate()}</span>
                      {items.length > 0 && (
                        <div className="mt-1 flex gap-0.5">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSel ? 'bg-white' : hasSurgery ? 'bg-rose-500' : 'bg-teal-600'
                            }`}
                          />
                          {items.length > 2 && (
                            <span className={`h-1.5 w-1.5 rounded-full ${isSel ? 'bg-teal-200' : 'bg-sky-400'}`} />
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Quick Preview */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-400">Selected Day</div>
                  <div className="text-sm font-bold text-slate-900">{formatShortDate(selectedDate)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeView('daily')}
                  className="rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  Open Full Day
                </button>
              </div>
              {dayItems.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">No activities scheduled on this date.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {dayItems.map((it) => (
                    <li
                      key={it.id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="tabular-nums font-mono text-[11px] font-bold text-teal-700">
                          {it.startTime}
                        </span>
                        <span className="truncate font-medium text-slate-800">{it.title}</span>
                      </div>
                      <StatusPill status={it.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Activity / Appointment Sheet */}
      <BottomSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Schedule Activity"
        subtitle={`For ${formatShortDate(selectedDate)}`}
      >
        <form onSubmit={handleAddItem} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Title *</label>
            <input
              className={mobileInputCls}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Post-op check or equipment review"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Type</label>
              <select
                className={mobileInputCls}
                value={newKind}
                onChange={(e) => setNewKind(e.target.value as ActivityKind)}
              >
                <option value="APPOINTMENT">Appointment</option>
                <option value="SURGERY">OR / Post-Op</option>
                <option value="TASK">Clinic Task</option>
                <option value="ROUND">Huddle / Round</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Room</label>
              <input
                className={mobileInputCls}
                value={newRoom}
                onChange={(e) => setNewRoom(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Start Time</label>
              <input
                type="time"
                className={mobileInputCls}
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">End Time</label>
              <input
                type="time"
                className={mobileInputCls}
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Patient (optional)
            </label>
            <select
              className={mobileInputCls}
              value={newPatientId}
              onChange={(e) => setNewPatientId(e.target.value)}
            >
              <option value="">No linked patient</option>
              {state.patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.mrn})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              What Needs To Be Done (comma-separated checklist)
            </label>
            <input
              className={mobileInputCls}
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="e.g. Check IOP, Sign chart, Update Rx"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Details</label>
            <textarea
              className={mobileInputCls}
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Clinical or operational instructions..."
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white shadow-sm active:scale-[0.99] cursor-pointer"
          >
            Save to Schedule
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
