import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { buildInitialState } from '../data/seed';
import type {
  AppointmentStatus,
  ExpenseCategory,
  MobileState,
  ScheduleItem,
} from '../types';

const STORAGE_KEY = 'nevex_doctor_mobile_v1';

interface MobileStoreValue {
  state: MobileState;
  setActiveBranchId: (branchId: string) => void;
  toggleChecklistItem: (scheduleId: string, itemId: string) => void;
  updateScheduleStatus: (scheduleId: string, status: AppointmentStatus) => void;
  addScheduleItem: (item: Omit<ScheduleItem, 'id'>) => void;
  addPatientNote: (patientId: string, text: string) => void;
  markPatientCompleted: (patientId: string) => void;
  addExpense: (input: {
    title: string;
    category: ExpenseCategory;
    accountId: string;
    branchId: string;
    amount: number;
    date: string;
    notes?: string;
  }) => void;
  deleteExpense: (expenseId: string) => void;
  setPrivacyHidden: (hidden: boolean) => void;
  updatePinConfig: (pinEnabled: boolean, pinCode?: string) => void;
  resetDemoData: () => void;
}

const MobileStoreContext = createContext<MobileStoreValue | null>(null);

function loadState(): MobileState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MobileState;
      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.schedule)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return buildInitialState();
}

export function MobileStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MobileState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const setActiveBranchId = useCallback((branchId: string) => {
    setState((prev) => ({ ...prev, activeBranchId: branchId }));
  }, []);

  const toggleChecklistItem = useCallback((scheduleId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule.map((s) =>
        s.id !== scheduleId
          ? s
          : {
              ...s,
              whatToDo: s.whatToDo.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
            }
      ),
    }));
  }, []);

  const updateScheduleStatus = useCallback((scheduleId: string, status: AppointmentStatus) => {
    setState((prev) => {
      const target = prev.schedule.find((s) => s.id === scheduleId);
      const nextSchedule = prev.schedule.map((s) =>
        s.id === scheduleId ? { ...s, status } : s
      );
      let nextPatients = prev.patients;
      if (target?.patientId && status === 'COMPLETED' && target.status !== 'COMPLETED') {
        nextPatients = prev.patients.map((p) =>
          p.id !== target.patientId
            ? p
            : {
                ...p,
                latestStatus: 'COMPLETED',
                completedVisits: Math.min(p.totalVisits, p.completedVisits + 1),
                lastVisitDate: target.date,
              }
        );
      } else if (target?.patientId) {
        nextPatients = prev.patients.map((p) =>
          p.id === target.patientId ? { ...p, latestStatus: status } : p
        );
      }
      return { ...prev, schedule: nextSchedule, patients: nextPatients };
    });
  }, []);

  const addScheduleItem = useCallback((item: Omit<ScheduleItem, 'id'>) => {
    const id = `sch_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      schedule: [...prev.schedule, { ...item, id }],
    }));
  }, []);

  const addPatientNote = useCallback((patientId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id !== patientId
          ? p
          : {
              ...p,
              notes: [
                { id: `note_${Date.now()}`, date: today, author: prev.doctorName, text: trimmed },
                ...p.notes,
              ],
            }
      ),
    }));
  }, []);

  const markPatientCompleted = useCallback((patientId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id !== patientId || p.latestStatus === 'COMPLETED'
          ? p
          : {
              ...p,
              latestStatus: 'COMPLETED',
              completedVisits: Math.min(p.totalVisits + 1, p.completedVisits + 1),
              totalVisits: Math.max(p.totalVisits, p.completedVisits + 1),
              lastVisitDate: today,
            }
      ),
      schedule: prev.schedule.map((s) =>
        s.patientId === patientId && s.status !== 'COMPLETED' && s.status !== 'CANCELLED'
          ? { ...s, status: 'COMPLETED' }
          : s
      ),
    }));
  }, []);

  const addExpense = useCallback(
    (input: {
      title: string;
      category: ExpenseCategory;
      accountId: string;
      branchId: string;
      amount: number;
      date: string;
      notes?: string;
    }) => {
      const id = `exp_${Date.now()}`;
      setState((prev) => ({
        ...prev,
        expenses: [{ id, ...input }, ...prev.expenses],
        accounts: prev.accounts.map((a) =>
          a.id !== input.accountId
            ? a
            : {
                ...a,
                balance: Math.max(0, a.balance - input.amount),
                monthOutflow: a.monthOutflow + input.amount,
              }
        ),
      }));
    },
    []
  );

  const deleteExpense = useCallback((expenseId: string) => {
    setState((prev) => {
      const exp = prev.expenses.find((e) => e.id === expenseId);
      if (!exp) return prev;
      return {
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expenseId),
        accounts: prev.accounts.map((a) =>
          a.id !== exp.accountId
            ? a
            : {
                ...a,
                balance: a.balance + exp.amount,
                monthOutflow: Math.max(0, a.monthOutflow - exp.amount),
              }
        ),
      };
    });
  }, []);

  const setPrivacyHidden = useCallback((hidden: boolean) => {
    setState((prev) => ({ ...prev, privacy: { ...prev.privacy, hidden } }));
  }, []);

  const updatePinConfig = useCallback((pinEnabled: boolean, pinCode?: string) => {
    setState((prev) => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        pinEnabled,
        pinCode: pinCode && /^\d{4}$/.test(pinCode) ? pinCode : prev.privacy.pinCode,
      },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildInitialState();
    setState(fresh);
  }, []);

  return (
    <MobileStoreContext.Provider
      value={{
        state,
        setActiveBranchId,
        toggleChecklistItem,
        updateScheduleStatus,
        addScheduleItem,
        addPatientNote,
        markPatientCompleted,
        addExpense,
        deleteExpense,
        setPrivacyHidden,
        updatePinConfig,
        resetDemoData,
      }}
    >
      {children}
    </MobileStoreContext.Provider>
  );
}

export function useMobileStore(): MobileStoreValue {
  const ctx = useContext(MobileStoreContext);
  if (!ctx) throw new Error('useMobileStore must be used inside MobileStoreProvider');
  return ctx;
}
