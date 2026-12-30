import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useMobileStore } from '../context/MobileStore';
import {
  formatMoney,
  formatMoneyExact,
  isSameMonth,
  isSameWeek,
  toYmd,
} from '../lib/format';
import { BottomSheet, mobileInputCls } from '../components/MobileUI';
import type { ExpenseCategory, FinancePeriod, FinancialAccount } from '../types';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Supplies',
  'Staff',
  'Equipment',
  'Rent',
  'Utilities',
  'Labs',
];

const CAT_COLORS: Record<ExpenseCategory, string> = {
  Supplies: '#0f766e',
  Staff: '#0284c7',
  Equipment: '#7c3aed',
  Rent: '#e11d48',
  Utilities: '#f59e0b',
  Labs: '#475569',
};

function AccountIcon({ type }: { type: FinancialAccount['type'] }) {
  if (type === 'BANK') return <Building2 className="h-4 w-4 text-sky-700" />;
  if (type === 'CASH') return <Banknote className="h-4 w-4 text-emerald-700" />;
  if (type === 'POS') return <CreditCard className="h-4 w-4 text-violet-700" />;
  return <ShieldCheck className="h-4 w-4 text-amber-700" />;
}

export function FinanceTab({ onRequestReveal }: { onRequestReveal: () => void }) {
  const {
    state,
    addExpense,
    deleteExpense,
    setPrivacyHidden,
    updatePinConfig,
    resetDemoData,
  } = useMobileStore();

  const today = useMemo(() => new Date(), []);
  const todayStr = toYmd(today);
  const hidden = state.privacy.hidden;

  const [period, setPeriod] = useState<FinancePeriod>('month');
  const [catFilter, setCatFilter] = useState<'ALL' | ExpenseCategory>('ALL');
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<FinancialAccount | null>(null);

  // Expense form
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Supplies');
  const [expAmount, setExpAmount] = useState('');
  const [expAccountId, setExpAccountId] = useState(state.accounts[0]?.id || 'acc_cash_cai');
  const [expDate, setExpDate] = useState(todayStr);
  const [expNotes, setExpNotes] = useState('');

  // Security PIN config draft
  const [pinDraft, setPinDraft] = useState(state.privacy.pinCode);

  const branchMatch = (bId: string) =>
    state.activeBranchId === 'ALL' || bId === state.activeBranchId;

  const periodMatch = (ymd: string) => {
    if (period === 'today') return ymd === todayStr;
    if (period === 'week') return isSameWeek(ymd, today);
    return isSameMonth(ymd, today);
  };

  const accounts = useMemo(
    () => state.accounts.filter((a) => branchMatch(a.branchId)),
    [state.accounts, state.activeBranchId]
  );

  const filteredRevenues = useMemo(
    () => state.revenues.filter((r) => branchMatch(r.branchId) && periodMatch(r.date)),
    [state.revenues, state.activeBranchId, period, todayStr]
  );

  const filteredExpenses = useMemo(
    () =>
      state.expenses.filter(
        (e) =>
          branchMatch(e.branchId) &&
          periodMatch(e.date) &&
          (catFilter === 'ALL' || e.category === catFilter)
      ),
    [state.expenses, state.activeBranchId, period, catFilter, todayStr]
  );

  const totalRevenue = filteredRevenues.reduce((s, r) => s + r.amount, 0);
  const totalExpensesAll = state.expenses
    .filter((e) => branchMatch(e.branchId) && periodMatch(e.date))
    .reduce((s, e) => s + e.amount, 0);
  const totalAccountsBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const netProfit = totalRevenue - totalExpensesAll;

  const expenseBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of state.expenses.filter((x) => branchMatch(x.branchId) && periodMatch(x.date))) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [state.expenses, state.activeBranchId, period, todayStr]);

  const handlePrivacyToggle = () => {
    if (hidden) {
      if (state.privacy.pinEnabled) onRequestReveal();
      else setPrivacyHidden(false);
    } else {
      setPrivacyHidden(true);
    }
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(amountNum) || amountNum <= 0) return;
    const acc = state.accounts.find((a) => a.id === expAccountId);
    addExpense({
      title: expTitle.trim(),
      category: expCategory,
      accountId: expAccountId,
      branchId: acc?.branchId || state.branches[0].id,
      amount: amountNum,
      date: expDate,
      notes: expNotes.trim() || undefined,
    });
    setExpTitle('');
    setExpAmount('');
    setExpNotes('');
    setAddExpenseOpen(false);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header with Security / Hide Controls */}
      <div className="safe-pt rounded-b-3xl bg-slate-900 px-4 pb-5 text-white shadow-lg">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-extrabold tracking-tight">
              Revenue &amp; Accounts
            </h1>
            <p className="text-[11px] text-slate-400">
              {hidden
                ? 'Privacy mode active — figures masked'
                : 'Total revenue, balances & expense tracking'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrivacyToggle}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                hidden
                  ? 'bg-amber-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-800 text-slate-200'
              }`}
            >
              {hidden ? (
                <>
                  {state.privacy.pinEnabled ? <Lock className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>Reveal</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSecurityOpen(true)}
              aria-label="Financial security settings"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-teal-300 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Period Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-800 p-1">
          {(
            [
              ['today', 'Today'],
              ['week', 'This Week'],
              ['month', 'This Month'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                period === key ? 'bg-teal-600 text-white' : 'text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Revenue & Profit Summary */}
        <div className="mt-4 rounded-2xl border border-slate-700/80 bg-slate-800/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-teal-300">
              Total Revenue ({period})
            </span>
            <span className="text-[10px] font-semibold text-slate-400">
              All Accts: {formatMoney(totalAccountsBalance, hidden)}
            </span>
          </div>
          <div className="tabular-nums mt-1 font-display text-2xl font-extrabold text-white">
            {formatMoneyExact(totalRevenue, hidden)}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-700/80 pt-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300">
                <ArrowDownRight className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[10px] text-slate-400">Expenses</div>
                <div className="tabular-nums font-bold text-rose-200">
                  {formatMoney(totalExpensesAll, hidden)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
                <ArrowUpRight className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[10px] text-slate-400">Net Profit</div>
                <div className="tabular-nums font-bold text-emerald-300">
                  {formatMoney(netProfit, hidden)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4">
        {/* Financial Accounts */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Financial Accounts ({accounts.length})
            </h2>
            {state.privacy.pinEnabled && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700">
                <Lock className="h-3 w-3" /> PIN Protected
              </span>
            )}
          </div>
          <div className="space-y-2">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => setSelectedAccount(acc)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-xs active:scale-[0.99] cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                    <AccountIcon type={acc.type} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">{acc.name}</div>
                    <div className="truncate text-[11px] text-slate-500">
                      {acc.bankOrLocation} • <span className="font-mono">{acc.accountNumberMasked}</span>
                    </div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="tabular-nums text-sm font-extrabold text-slate-900">
                    {formatMoney(acc.balance, hidden)}
                  </div>
                  <div className="text-[10px] text-emerald-700">
                    {hidden ? '•••' : `+${Math.round(acc.monthInflow / 1000)}k mo`}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Expense Breakdown Visual */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Expenses Breakdown</h2>
              <p className="text-[11px] text-slate-500">Track clinic spending by category</p>
            </div>
            <button
              type="button"
              onClick={() => setAddExpenseOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Expense
            </button>
          </div>

          {hidden ? (
            <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 py-8 text-center">
              <Lock className="mb-2 h-5 w-5 text-amber-600" />
              <p className="text-xs font-semibold text-slate-700">
                Sensitive expense data is hidden
              </p>
              <button
                type="button"
                onClick={handlePrivacyToggle}
                className="mt-2 rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-bold text-slate-950 cursor-pointer"
              >
                {state.privacy.pinEnabled ? 'Unlock with PIN' : 'Show Amounts'}
              </button>
            </div>
          ) : expenseBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No expenses recorded for this period.
            </p>
          ) : (
            <div className="grid grid-cols-12 items-center gap-2">
              <div className="col-span-5 h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={28}
                      outerRadius={50}
                      paddingAngle={2}
                    >
                      {expenseBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={CAT_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v.toLocaleString()} EGP`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="col-span-7 space-y-1.5">
                {expenseBreakdown.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CAT_COLORS[entry.name] }}
                      />
                      {entry.name}
                    </span>
                    <span className="tabular-nums font-semibold text-slate-900">
                      {formatMoney(entry.value, false)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Expenses List */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Expenses ({filteredExpenses.length})
            </h2>
          </div>

          <div className="no-scrollbar mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
            {(['ALL', ...EXPENSE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                  catFilter === cat ? 'bg-teal-700 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat}
              </button>
            ))}
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-400">
              No expenses match this filter.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: CAT_COLORS[exp.category] }}
                      />
                      <span className="truncate text-xs font-bold text-slate-900">{exp.title}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      {exp.category} • {exp.date}
                      {exp.notes ? ` • ${exp.notes}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tabular-nums text-xs font-bold text-rose-700">
                      {hidden ? '•••••' : `-${formatMoney(exp.amount, false)}`}
                    </span>
                    <button
                      type="button"
                      aria-label="Delete expense"
                      onClick={() => deleteExpense(exp.id)}
                      className="rounded-lg p-1 text-slate-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Add Expense Bottom Sheet */}
      <BottomSheet
        open={addExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
        title="Record Clinic Expense"
        subtitle="Deducts automatically from the selected account"
      >
        <form onSubmit={handleAddExpense} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Expense Title *</label>
            <input
              className={mobileInputCls}
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="e.g. Sterile drapes, lab invoice"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Amount (EGP) *</label>
              <input
                type="number"
                min={1}
                step="0.01"
                className={mobileInputCls}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                className={mobileInputCls}
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Pay From Account</label>
              <select
                className={mobileInputCls}
                value={expAccountId}
                onChange={(e) => setExpAccountId(e.target.value)}
              >
                {state.accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date</label>
              <input
                type="date"
                className={mobileInputCls}
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes (optional)</label>
            <input
              className={mobileInputCls}
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              placeholder="Receipt or vendor reference"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-teal-700 py-3 text-sm font-bold text-white cursor-pointer"
          >
            Save Expense
          </button>
        </form>
      </BottomSheet>

      {/* Account Detail Sheet */}
      <BottomSheet
        open={Boolean(selectedAccount)}
        onClose={() => setSelectedAccount(null)}
        title={selectedAccount?.name || ''}
        subtitle={
          selectedAccount
            ? `${selectedAccount.bankOrLocation} • ${selectedAccount.accountNumberMasked}`
            : undefined
        }
      >
        {selectedAccount && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900 p-4 text-white">
              <div className="text-[10px] uppercase tracking-wider text-teal-400">Current Balance</div>
              <div className="tabular-nums mt-1 font-display text-2xl font-extrabold">
                {formatMoneyExact(selectedAccount.balance, hidden)}
              </div>
              <div className="mt-3 flex justify-between border-t border-slate-700 pt-2.5 text-xs">
                <span className="text-emerald-300">
                  Inflow: {formatMoney(selectedAccount.monthInflow, hidden)}
                </span>
                <span className="text-rose-300">
                  Outflow: {formatMoney(selectedAccount.monthOutflow, hidden)}
                </span>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Recent Activity
              </h4>
              <div className="space-y-2">
                {state.revenues
                  .filter((r) => r.accountId === selectedAccount.id)
                  .slice(0, 5)
                  .map((r) => (
                    <div key={r.id} className="flex justify-between rounded-xl bg-emerald-50/60 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-800">{r.title}</div>
                        <div className="text-[10px] text-slate-500">{r.date} • {r.method}</div>
                      </div>
                      <span className="tabular-nums font-bold text-emerald-700">
                        {hidden ? '•••' : `+${formatMoney(r.amount, false)}`}
                      </span>
                    </div>
                  ))}
                {state.expenses
                  .filter((e) => e.accountId === selectedAccount.id)
                  .slice(0, 5)
                  .map((e) => (
                    <div key={e.id} className="flex justify-between rounded-xl bg-rose-50/60 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-800">{e.title}</div>
                        <div className="text-[10px] text-slate-500">{e.date} • {e.category}</div>
                      </div>
                      <span className="tabular-nums font-bold text-rose-700">
                        {hidden ? '•••' : `-${formatMoney(e.amount, false)}`}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Financial Security & Privacy Settings Sheet */}
      <BottomSheet
        open={securityOpen}
        onClose={() => setSecurityOpen(false)}
        title="Financial Security & Privacy"
        subtitle="Control access to sensitive clinic revenue & account figures"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 p-4">
            <div>
              <div className="text-sm font-bold text-slate-900">Hide Sensitive Figures</div>
              <div className="text-xs text-slate-500">
                Masks revenue, balances &amp; expenses across Dashboard &amp; Finance
              </div>
            </div>
            <button
              type="button"
              onClick={handlePrivacyToggle}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                hidden ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {hidden ? 'Hidden' : 'Visible'}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-slate-900">Require PIN to Reveal</div>
                <div className="text-xs text-slate-500">
                  Restrict revealing hidden financial figures with a 4-digit PIN
                </div>
              </div>
              <button
                type="button"
                onClick={() => updatePinConfig(!state.privacy.pinEnabled, pinDraft)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                  state.privacy.pinEnabled ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {state.privacy.pinEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                className={`${mobileInputCls} font-mono tracking-widest`}
                value={pinDraft}
                onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-digit PIN"
              />
              <button
                type="button"
                onClick={() => {
                  if (pinDraft.length === 4) {
                    updatePinConfig(state.privacy.pinEnabled, pinDraft);
                    setSecurityOpen(false);
                  }
                }}
                className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Save PIN
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Current demo PIN: <span className="font-mono font-semibold text-slate-600">{state.privacy.pinCode}</span>. Locking protects amounts locally inside this mobile session.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset mobile demo data back to defaults?')) {
                resetDemoData();
                setSecurityOpen(false);
              }
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Local Demo Data
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
