import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMobileStore } from '../context/MobileStore';
import { formatShortDate } from '../lib/format';
import { BottomSheet, mobileInputCls, StatusPill } from '../components/MobileUI';
import type { PatientRecord } from '../types';

type FilterChip = 'ALL' | 'COMPLETED' | 'ACTIVE' | 'POST_OP' | 'SCHEDULED';

export function PatientsTab({
  selectedPatientId,
  onSelectPatient,
}: {
  selectedPatientId: string | null;
  onSelectPatient: (id: string | null) => void;
}) {
  const { state, addPatientNote, markPatientCompleted } = useMobileStore();
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState<FilterChip>('ALL');
  const [noteDraft, setNoteDraft] = useState('');

  const branchPatients = useMemo(
    () =>
      state.patients.filter(
        (p) => state.activeBranchId === 'ALL' || p.branchId === state.activeBranchId
      ),
    [state.patients, state.activeBranchId]
  );

  const totalPatients = branchPatients.length;
  const completedCount = branchPatients.filter((p) => p.latestStatus === 'COMPLETED').length;
  const totalCompletedVisits = branchPatients.reduce((s, p) => s + p.completedVisits, 0);
  const completionPct =
    totalPatients > 0 ? Math.round((completedCount / totalPatients) * 100) : 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return branchPatients.filter((p) => {
      if (chip === 'COMPLETED' && p.latestStatus !== 'COMPLETED') return false;
      if (chip === 'ACTIVE' && !['CHECKED_IN', 'IN_PROGRESS'].includes(p.latestStatus)) return false;
      if (chip === 'SCHEDULED' && p.latestStatus !== 'SCHEDULED') return false;
      if (chip === 'POST_OP' && !p.tags.some((t) => t.toLowerCase().includes('post-op'))) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.mrn.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.ophth?.diagnosis.toLowerCase().includes(q) ?? false)
      );
    });
  }, [branchPatients, query, chip]);

  const activePatient: PatientRecord | null =
    state.patients.find((p) => p.id === selectedPatientId) ?? null;

  const patientSchedule = useMemo(() => {
    if (!activePatient) return [];
    return state.schedule
      .filter((s) => s.patientId === activePatient.id)
      .sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime));
  }, [activePatient, state.schedule]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient || !noteDraft.trim()) return;
    addPatientNote(activePatient.id, noteDraft);
    setNoteDraft('');
  };

  const branchName = (id: string) =>
    state.branches.find((b) => b.id === id)?.name || 'Clinic Branch';

  return (
    <div className="space-y-4 pb-6">
      {/* Sticky Header & KPI Strip */}
      <div className="safe-pt sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 pb-3 backdrop-blur-md">
        <h1 className="font-display text-lg font-extrabold text-slate-900">
          Clinic &amp; Patient Management
        </h1>
        <p className="text-[11px] text-slate-500">
          {state.activeBranchId === 'ALL'
            ? 'All clinic branches'
            : branchName(state.activeBranchId)}
        </p>

        {/* Search Input */}
        <div className="relative mt-3">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            className={`${mobileInputCls} pl-10`}
            placeholder="Search name, MRN, phone or diagnosis..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Filter Chips */}
        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ['ALL', `All (${totalPatients})`],
              ['COMPLETED', `Completed (${completedCount})`],
              ['ACTIVE', 'In Clinic'],
              ['POST_OP', 'Post-Op'],
              ['SCHEDULED', 'Scheduled'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setChip(key)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                chip === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 px-4">
        {/* Summary KPI Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs">
            <Users className="h-4 w-4 text-sky-600" />
            <div className="tabular-nums mt-1.5 font-display text-xl font-extrabold text-slate-900">
              {totalPatients}
            </div>
            <div className="text-[10px] font-semibold text-slate-500">Total Patients</div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 shadow-xs">
            <UserCheck className="h-4 w-4 text-emerald-700" />
            <div className="tabular-nums mt-1.5 font-display text-xl font-extrabold text-emerald-900">
              {completedCount}
            </div>
            <div className="text-[10px] font-semibold text-emerald-700">Done ({completionPct}%)</div>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-teal-700" />
            <div className="tabular-nums mt-1.5 font-display text-xl font-extrabold text-slate-900">
              {totalCompletedVisits}
            </div>
            <div className="text-[10px] font-semibold text-slate-500">Completed Visits</div>
          </div>
        </div>

        {/* Individual Patient Cards */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">No matching patients</p>
            <p className="mt-1 text-xs text-slate-400">Clear your search or switch filter chips.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((p) => {
              const hasAllergy = p.allergies && p.allergies.toLowerCase() !== 'none known';
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPatient(p.id)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-xs transition-transform active:scale-[0.99] cursor-pointer"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-sm font-extrabold ${
                      p.latestStatus === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : p.latestStatus === 'IN_PROGRESS'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {p.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-slate-900">
                        {p.fullName}
                      </span>
                      <StatusPill status={p.latestStatus} />
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                      <span className="font-mono text-[10px] text-teal-700">{p.mrn}</span>
                      <span>• {p.age}y {p.gender[0]}</span>
                      <span>• {p.completedVisits}/{p.totalVisits} visits</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {hasAllergy && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                          <AlertCircle className="h-2.5 w-2.5" /> {p.allergies}
                        </span>
                      )}
                      {p.tags
                        .filter((t) => t !== 'Allergy')
                        .slice(0, 2)
                        .map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                          >
                            {tag}
                          </span>
                        ))}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Individual Patient Profile Sheet */}
      <BottomSheet
        open={Boolean(activePatient)}
        onClose={() => onSelectPatient(null)}
        title={activePatient?.fullName || ''}
        subtitle={
          activePatient
            ? `${activePatient.mrn} • ${activePatient.age} yrs, ${activePatient.gender}`
            : undefined
        }
        fullHeight
      >
        {activePatient && (
          <div className="space-y-4">
            {/* Quick Action Bar */}
            <div className="flex gap-2">
              <a
                href={`tel:${activePatient.phone.replace(/\s+/g, '')}`}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white"
              >
                <Phone className="h-3.5 w-3.5" /> Call Patient
              </a>
              {activePatient.latestStatus !== 'COMPLETED' ? (
                <button
                  type="button"
                  onClick={() => markPatientCompleted(activePatient.id)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
                </button>
              ) : (
                <div className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Visit Completed
                </div>
              )}
            </div>

            {/* Allergy Alert */}
            {activePatient.allergies && activePatient.allergies.toLowerCase() !== 'none known' && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                Allergy Alert: {activePatient.allergies}
              </div>
            )}

            {/* Personal Information */}
            <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Personal Information
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Phone className="h-3.5 w-3.5" /> Phone
                  </span>
                  <span className="tabular-nums font-semibold text-slate-900">{activePatient.phone}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Mail className="h-3.5 w-3.5" /> Email
                  </span>
                  <span className="truncate font-semibold text-slate-900">{activePatient.email || '—'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <MapPin className="h-3.5 w-3.5" /> Address
                  </span>
                  <span className="text-right font-semibold text-slate-900">{activePatient.address}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-2.5">
                  <div>
                    <div className="text-[10px] text-slate-400">Date of Birth</div>
                    <div className="font-mono font-semibold text-slate-800">{activePatient.dateOfBirth}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Blood Type</div>
                    <div className="font-bold text-rose-700">{activePatient.bloodType}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">National ID</div>
                    <div className="font-mono text-[11px] font-semibold text-slate-800">{activePatient.nationalId}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Visits Completed</div>
                    <div className="font-semibold text-emerald-700">
                      {activePatient.completedVisits} of {activePatient.totalVisits}
                    </div>
                  </div>
                </div>
                <div className="border-t border-slate-200/80 pt-2">
                  <div className="text-[10px] text-slate-400">Emergency Contact</div>
                  <div className="font-medium text-slate-800">{activePatient.emergencyContact}</div>
                </div>
              </div>
            </section>

            {/* Ophthalmology Snapshot */}
            {activePatient.ophth && (
              <section className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                <div className="mb-2 flex items-center gap-1.5">
                  <Eye className="h-4 w-4 text-teal-700" />
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                    Ophthalmology Summary
                  </h4>
                </div>
                <div className="text-xs font-bold text-slate-900">{activePatient.ophth.diagnosis}</div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-white p-2.5 ring-1 ring-teal-100">
                    <div className="font-mono text-[10px] font-bold text-teal-700">OD (Right Eye)</div>
                    <div className="mt-1 text-slate-700">VA: <strong>{activePatient.ophth.vaOd}</strong></div>
                    <div className="text-slate-700">IOP: <strong>{activePatient.ophth.iopOd}</strong></div>
                    <div className="font-mono text-[10px] text-slate-500">Rx: {activePatient.ophth.rxOd}</div>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 ring-1 ring-teal-100">
                    <div className="font-mono text-[10px] font-bold text-teal-700">OS (Left Eye)</div>
                    <div className="mt-1 text-slate-700">VA: <strong>{activePatient.ophth.vaOs}</strong></div>
                    <div className="text-slate-700">IOP: <strong>{activePatient.ophth.iopOs}</strong></div>
                    <div className="font-mono text-[10px] text-slate-500">Rx: {activePatient.ophth.rxOs}</div>
                  </div>
                </div>
                {activePatient.ophth.postOpNote && (
                  <p className="mt-2 rounded-xl bg-white/90 p-2.5 text-[11px] text-slate-700 ring-1 ring-teal-100">
                    <strong>Post-Op:</strong> {activePatient.ophth.postOpNote}
                  </p>
                )}
              </section>
            )}

            {/* Medical History */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <h4 className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Medical &amp; Ocular History
              </h4>
              <p className="text-xs leading-relaxed text-slate-700">{activePatient.medicalHistory}</p>
            </section>

            {/* Visit Timeline */}
            <section>
              <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Appointments ({patientSchedule.length})
              </h4>
              {patientSchedule.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Last visit: {formatShortDate(activePatient.lastVisitDate)}
                </p>
              ) : (
                <div className="space-y-2">
                  {patientSchedule.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900">{s.title}</div>
                        <div className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                          <CalendarDays className="h-3 w-3" />
                          {formatShortDate(s.date)} • {s.startTime}
                        </div>
                      </div>
                      <StatusPill status={s.status} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quick Doctor Notes */}
            <section>
              <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Doctor Notes ({activePatient.notes.length})
              </h4>
              <form onSubmit={handleSaveNote} className="mb-2.5 flex gap-2">
                <input
                  className={`${mobileInputCls} py-2 text-xs`}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Add quick follow-up note..."
                />
                <button
                  type="submit"
                  aria-label="Save note"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
              <div className="space-y-2">
                {activePatient.notes.map((n) => (
                  <div key={n.id} className="rounded-xl bg-slate-50 p-3 text-xs ring-1 ring-slate-200/70">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span className="font-semibold text-slate-600">{n.author}</span>
                      <span>{n.date}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{n.text}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
