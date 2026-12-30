import React, { useMemo, useState } from 'react';
import { MobileStoreProvider, useMobileStore } from './context/MobileStore';
import { BottomNav } from './components/BottomNav';
import { PinUnlockModal } from './components/MobileUI';
import { DashboardTab } from './pages/DashboardTab';
import { ScheduleTab } from './pages/ScheduleTab';
import { PatientsTab } from './pages/PatientsTab';
import { FinanceTab } from './pages/FinanceTab';
import { toYmd } from './lib/format';
import type { ScheduleView, TabKey } from './types';

function MobileShell() {
  const { state, setPrivacyHidden } = useMobileStore();
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [scheduleView, setScheduleView] = useState<ScheduleView>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(toYmd(new Date()));
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);

  const pendingTodayCount = useMemo(() => {
    const today = toYmd(new Date());
    return state.schedule.filter(
      (s) =>
        s.date === today &&
        s.status !== 'COMPLETED' &&
        s.status !== 'CANCELLED' &&
        (state.activeBranchId === 'ALL' || s.branchId === state.activeBranchId)
    ).length;
  }, [state.schedule, state.activeBranchId]);

  const handleOpenScheduleView = (view: ScheduleView, date?: string) => {
    if (date) setSelectedDate(date);
    setScheduleView(view);
    setActiveTab('schedule');
  };

  const handleOpenPatientFromSchedule = (patientId: string) => {
    setSelectedPatientId(patientId);
    setActiveTab('patients');
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-slate-50">
      <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-slate-50">
        <main className="no-scrollbar flex-1 overflow-y-auto overflow-x-hidden">
          {activeTab === 'dashboard' && (
            <DashboardTab
              onJumpTab={setActiveTab}
              onOpenScheduleView={handleOpenScheduleView}
              onRequestReveal={() => setPinModalOpen(true)}
            />
          )}
          {activeTab === 'schedule' && (
            <ScheduleTab
              view={scheduleView}
              onChangeView={setScheduleView}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onOpenPatient={handleOpenPatientFromSchedule}
            />
          )}
          {activeTab === 'patients' && (
            <PatientsTab
              selectedPatientId={selectedPatientId}
              onSelectPatient={setSelectedPatientId}
            />
          )}
          {activeTab === 'finance' && (
            <FinanceTab onRequestReveal={() => setPinModalOpen(true)} />
          )}
        </main>

        <BottomNav
          active={activeTab}
          onChange={setActiveTab}
          badgeCounts={{ schedule: pendingTodayCount }}
        />

        <PinUnlockModal
          open={pinModalOpen}
          onClose={() => setPinModalOpen(false)}
          expectedPin={state.privacy.pinCode}
          onSuccess={() => {
            setPrivacyHidden(false);
            setPinModalOpen(false);
          }}
        />
      </div>
    </div>
  );
}

export function App() {
  return (
    <MobileStoreProvider>
      <MobileShell />
    </MobileStoreProvider>
  );
}

export default App;
