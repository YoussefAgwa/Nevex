export type TabKey = 'dashboard' | 'schedule' | 'patients' | 'finance';
export type ScheduleView = 'daily' | 'weekly' | 'monthly';
export type FinancePeriod = 'today' | 'week' | 'month';

export type AppointmentStatus =
  | 'SCHEDULED'
  | 'CHECKED_IN'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type ActivityKind = 'APPOINTMENT' | 'SURGERY' | 'TASK' | 'ADMIN' | 'ROUND';

export type ExpenseCategory =
  | 'Supplies'
  | 'Staff'
  | 'Equipment'
  | 'Rent'
  | 'Utilities'
  | 'Labs';

export interface Branch {
  id: string;
  code: string;
  name: string;
  shortName: string;
  city: string;
}

export interface ClinicalNote {
  id: string;
  date: string;
  author: string;
  text: string;
}

export interface OphthSnapshot {
  vaOd: string;
  vaOs: string;
  iopOd: string;
  iopOs: string;
  rxOd: string;
  rxOs: string;
  pd?: string;
  diagnosis: string;
  postOpNote?: string;
}

export interface PatientRecord {
  id: string;
  mrn: string;
  fullName: string;
  initials: string;
  phone: string;
  email: string;
  nationalId: string;
  dateOfBirth: string;
  age: number;
  gender: 'Male' | 'Female';
  bloodType: string;
  address: string;
  branchId: string;
  allergies: string;
  medicalHistory: string;
  emergencyContact: string;
  tags: string[];
  latestStatus: AppointmentStatus;
  completedVisits: number;
  totalVisits: number;
  lastVisitDate: string;
  nextVisitDate?: string;
  ophth?: OphthSnapshot;
  notes: ClinicalNote[];
}

export interface ScheduleChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ScheduleItem {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  title: string;
  kind: ActivityKind;
  branchId: string;
  room: string;
  patientId?: string;
  patientName?: string;
  status: AppointmentStatus;
  priority: 'NORMAL' | 'HIGH' | 'URGENT';
  description: string;
  whatToDo: ScheduleChecklistItem[];
  fee?: number;
}

export interface FinancialAccount {
  id: string;
  name: string;
  bankOrLocation: string;
  accountNumberMasked: string;
  type: 'BANK' | 'CASH' | 'POS' | 'INSURANCE';
  branchId: string;
  balance: number;
  monthInflow: number;
  monthOutflow: number;
}

export interface RevenueEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  patientName?: string;
  accountId: string;
  branchId: string;
  method: 'Cash' | 'Card / POS' | 'Insurance' | 'Bank Transfer';
  amount: number;
}

export interface ExpenseEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: ExpenseCategory;
  accountId: string;
  branchId: string;
  amount: number;
  notes?: string;
}

export interface PrivacySettings {
  hidden: boolean;
  pinEnabled: boolean;
  pinCode: string; // 4-digit local demo PIN
}

export interface MobileState {
  doctorName: string;
  doctorTitle: string;
  activeBranchId: string; // 'ALL' or branch id
  branches: Branch[];
  patients: PatientRecord[];
  schedule: ScheduleItem[];
  accounts: FinancialAccount[];
  revenues: RevenueEntry[];
  expenses: ExpenseEntry[];
  privacy: PrivacySettings;
}
