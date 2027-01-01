import React, { useState } from 'react';
import { exportToCsv, formatMonthLabel, formatShortDate } from '../../utils/formatters.js';
import SelectMenu from '../SelectMenu.jsx';
import AdminCapitalProfitabilitySection from './AdminCapitalProfitabilitySection.jsx';
import AdminNetProfitSection from './AdminNetProfitSection.jsx';
import ForceCloseModal from '../ForceCloseModal.jsx';

const EXP_CATEGORY_OPTIONS = [
  { value: 'Office Rent', label: 'Office Rent' },
  { value: 'Staff Salary', label: 'Staff Salary' },
  { value: 'Travel & Fuel', label: 'Travel & Fuel' },
  { value: 'Stationery & Printing', label: 'Stationery & Printing' },
  { value: 'Utilities & Internet', label: 'Utilities & Internet' },
  { value: 'Miscellaneous', label: 'Miscellaneous' },
  { value: 'Others', label: 'Others' },
];

const EXP_MODE_OPTIONS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'Bank Transfer', label: 'Bank Transfer' },
];

export default function AdminReportsTab({ state, store, selectedReportMonth, setSelectedReportMonth, showToast }) {
  const [reportView, setReportView] = useState('portfolio');
  const [accountsView, setAccountsView] = useState('closed');
  const [forceCloseLoanTarget, setForceCloseLoanTarget] = useState(null);
  const [balanceYear, setBalanceYear] = useState('ALL');
  const [expMonth, setExpMonth] = useState('ALL');
  const [showExpForm, setShowExpForm] = useState(false);
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expCategory, setExpCategory] = useState('Office Rent');
  const [expCustomCategory, setExpCustomCategory] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expMode, setExpMode] = useState('Cash');
  const [expAmount, setExpAmount] = useState('');

  const report = store.getCompanyFinancialReport(selectedReportMonth);
  const summary = report.summary;
  const cm = report.currentMonth;

  const allExpenditures = (state?.expenditures || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const expMonths = Array.from(new Set(allExpenditures.map(e => String(e.date).slice(0, 7)))).sort((a, b) =>
    b.localeCompare(a)
  );
  const filteredExpenditures =
    expMonth === 'ALL' ? allExpenditures : allExpenditures.filter(e => String(e.date).startsWith(expMonth));
  const totalExpenditure = filteredExpenditures.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const handleAddExpenditure = (e) => {
    e.preventDefault();
    const finalCategory = expCategory === 'Others' ? (expCustomCategory.trim() || 'Others') : expCategory;
    try {
      store.addExpenditure({
        date: expDate,
        category: finalCategory,
        description: expDesc,
        mode: expMode,
        amount: expAmount,
      });
      setExpCustomCategory('');
      setExpDesc('');
      setExpAmount('');
      setShowExpForm(false);
      if (showToast) showToast('Expenditure recorded.', 'success');
    } catch (err) {
      if (showToast) showToast(`Error: ${err.message}`, 'error');
    }
  };

  const handleExportExpenditures = () => {
    const headers = ['Date', 'Submitted By', 'Category', 'Description', 'Mode', 'Amount'];
    const rows = filteredExpenditures.map(e => [
      formatShortDate(e.date),
      e.submittedBy || 'Administrator',
      e.category,
      e.description,
      e.mode,
      e.amount,
    ]);
    exportToCsv(`company-expenditures-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  const formatSignedCurrency = (val) => {
    const num = Number(val || 0);
    const abs = Math.abs(num).toLocaleString('en-IN');
    return num < 0 ? `-₹${abs}` : `₹${abs}`;
  };

  const monthlyBalanceRows = report.monthlyHistory || [];
  const balanceYears = Array.from(new Set(monthlyBalanceRows.map(m => String(m.month).slice(0, 4)))).sort((a, b) =>
    b.localeCompare(a)
  );
  const filteredBalanceRows =
    balanceYear === 'ALL'
      ? monthlyBalanceRows
      : monthlyBalanceRows.filter(m => String(m.month).startsWith(balanceYear));

  const balanceTotals = filteredBalanceRows.reduce(
    (acc, m) => {
      acc.interest += Number(m.totalInterest || 0);
      acc.expenses += Number(m.totalExpenses || 0);
      acc.net += Number(m.netBalance || 0);
      if (Number(m.netBalance || 0) > 0) acc.profitMonths += 1;
      return acc;
    },
    { interest: 0, expenses: 0, net: 0, profitMonths: 0 }
  );

  const handleExportBalanceSheet = () => {
    const headers = [
      'Month',
      'Month Code',
      'Monthly Interest Recovered',
      'Total Monthly Company Expenses',
      'Net Balance (Profit/Loss)',
      'Status',
    ];
    const rows = filteredBalanceRows.map(m => [
      formatMonthLabel(m.month),
      m.month,
      m.totalInterest,
      m.totalExpenses,
      m.netBalance,
      m.netBalance > 0 ? 'Profit' : m.netBalance < 0 ? 'Loss' : 'Break-even',
    ]);
    rows.push([
      'Total',
      balanceYear === 'ALL' ? 'All Years' : balanceYear,
      balanceTotals.interest,
      balanceTotals.expenses,
      balanceTotals.net,
      balanceTotals.net > 0 ? 'Profit' : balanceTotals.net < 0 ? 'Loss' : 'Break-even',
    ]);
    exportToCsv(`company-balance-sheet-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReportView('portfolio')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              reportView === 'portfolio'
                ? 'bg-[#202C24] text-white'
                : 'bg-white text-[#496B50] border border-[#B6C9B2]'
            }`}
          >
            Company Portfolio
          </button>
          <button
            type="button"
            onClick={() => setReportView('balance_sheet')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              reportView === 'balance_sheet'
                ? 'bg-[#202C24] text-white'
                : 'bg-white text-[#496B50] border border-[#B6C9B2]'
            }`}
          >
            Balance Sheet
          </button>
          <button
            type="button"
            onClick={() => setReportView('capital_profitability')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              reportView === 'capital_profitability'
                ? 'bg-[#202C24] text-white'
                : 'bg-white text-[#496B50] border border-[#B6C9B2]'
            }`}
          >
            Capital Profitability
          </button>
          <button
            type="button"
            onClick={() => setReportView('net_profit')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              reportView === 'net_profit'
                ? 'bg-[#202C24] text-white'
                : 'bg-white text-[#496B50] border border-[#B6C9B2]'
            }`}
          >
            Net Profit
          </button>
          <button
            type="button"
            onClick={() => setReportView('expenditure')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              reportView === 'expenditure'
                ? 'bg-[#202C24] text-white'
                : 'bg-white text-[#496B50] border border-[#B6C9B2]'
            }`}
          >
            Expenditure
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {reportView === 'balance_sheet' && (
            <button
              type="button"
              onClick={handleExportBalanceSheet}
              className="min-h-[38px] px-3.5 sm:px-4 py-2 bg-white border border-[#B6C9B2] text-[#202C24] text-xs sm:text-sm font-semibold rounded-[8px] cursor-pointer"
            >
              Export Excel
            </button>
          )}
          {reportView === 'expenditure' && (
            <>
              <button
                type="button"
                onClick={handleExportExpenditures}
                className="min-h-[38px] px-3.5 sm:px-4 py-2 bg-white border border-[#B6C9B2] text-[#202C24] text-xs sm:text-sm font-semibold rounded-[8px] cursor-pointer"
              >
                Export Excel
              </button>
              <button
                type="button"
                onClick={() => setShowExpForm(prev => !prev)}
                className="min-h-[38px] px-3.5 sm:px-4 py-2 bg-[#496B50] text-white text-xs sm:text-sm font-semibold rounded-[8px] cursor-pointer"
              >
                {showExpForm ? 'Close' : '+ Add Expenditure'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[38px] px-3.5 sm:px-4 py-2 bg-[#202C24] text-white text-xs sm:text-sm font-semibold rounded-[8px] flex items-center gap-1.5 cursor-pointer"
          >
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {reportView === 'capital_profitability' ? (
        <AdminCapitalProfitabilitySection store={store} showToast={showToast} />
      ) : reportView === 'net_profit' ? (
        <AdminNetProfitSection state={state} store={store} showToast={showToast} />
      ) : reportView === 'balance_sheet' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">
                Total Interest Recovered
              </p>
              <p className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#496B50] tabular-nums">
                ₹{balanceTotals.interest.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">
                Total Company Expenses
              </p>
              <p className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#202C24] tabular-nums">
                ₹{balanceTotals.expenses.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">
                Net Balance (Profit)
              </p>
              <p
                className={`mt-1.5 text-xl sm:text-2xl font-semibold tabular-nums ${
                  balanceTotals.net < 0 ? 'text-[#B93822]' : 'text-[#496B50]'
                }`}
              >
                {formatSignedCurrency(balanceTotals.net)}
              </p>
            </div>
            <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">
                Profitable Months
              </p>
              <p className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#202C24] tabular-nums">
                {balanceTotals.profitMonths} / {filteredBalanceRows.length}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#202C24]">Monthly Balance Sheet (Profit &amp; Loss)</h4>
              {balanceYears.length > 1 && (
                <select
                  value={balanceYear}
                  onChange={e => setBalanceYear(e.target.value)}
                  className="min-h-[36px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1 text-xs font-medium text-[#202C24]"
                >
                  <option value="ALL">All Years ({monthlyBalanceRows.length} Months)</option>
                  {balanceYears.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              )}
            </div>

            {filteredBalanceRows.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#496B50]">
                No monthly interest or expense records found yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                      <th className="py-3 pl-6 pr-3 text-left whitespace-nowrap">Month</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">Monthly Interest Recovered</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">Total Monthly Company Expenses</th>
                      <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Net Balance (Profit)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EFE5]">
                    {filteredBalanceRows.map(m => {
                      const isLoss = m.netBalance < 0;
                      return (
                        <tr key={m.month} className="hover:bg-[#E8EFE5]/40 transition-colors">
                          <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                            <div className="font-semibold text-[#202C24]">{formatMonthLabel(m.month)}</div>
                            <div className="text-xs text-[#496B50] tabular-nums">{m.month}</div>
                          </td>
                          <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                            ₹{Number(m.totalInterest || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                            ₹{Number(m.totalExpenses || 0).toLocaleString('en-IN')}
                          </td>
                          <td
                            className={`py-3.5 pl-3 pr-6 text-right whitespace-nowrap tabular-nums font-semibold ${
                              isLoss ? 'text-[#B93822]' : 'text-[#496B50]'
                            }`}
                          >
                            {formatSignedCurrency(m.netBalance)}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                      <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">
                        ₹{balanceTotals.interest.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">
                        ₹{balanceTotals.expenses.toLocaleString('en-IN')}
                      </td>
                      <td
                        className={`py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold ${
                          balanceTotals.net < 0 ? 'text-[#B93822]' : 'text-[#496B50]'
                        }`}
                      >
                        {formatSignedCurrency(balanceTotals.net)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : reportView === 'expenditure' ? (
        <div className="space-y-5">
          {showExpForm && (
            <form
              onSubmit={handleAddExpenditure}
              className="bg-white rounded-[20px] border border-[#B6C9B2] p-5 md:p-6 space-y-4 no-print"
            >
              <h4 className="text-sm font-semibold text-[#202C24]">Record Company Expenditure</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={e => setExpDate(e.target.value)}
                    className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                    Category
                  </label>
                  <SelectMenu value={expCategory} onChange={setExpCategory} options={EXP_CATEGORY_OPTIONS} />
                  {expCategory === 'Others' && (
                    <input
                      type="text"
                      required
                      value={expCustomCategory}
                      onChange={e => setExpCustomCategory(e.target.value)}
                      placeholder="Enter custom category"
                      className="mt-2 w-full bg-white border border-[#B6C9B2] rounded-[10px] px-3 py-2 text-[#202C24]"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    required
                    value={expDesc}
                    onChange={e => setExpDesc(e.target.value)}
                    placeholder="Expense details"
                    className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                    Payment Mode
                  </label>
                  <SelectMenu value={expMode} onChange={setExpMode} options={EXP_MODE_OPTIONS} />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={expAmount}
                    onChange={e => setExpAmount(e.target.value)}
                    placeholder="0"
                    className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24] tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpForm(false)}
                  className="w-full sm:w-auto min-h-[40px] px-4 py-2 border border-[#B6C9B2] rounded-[8px] text-sm font-medium text-[#496B50] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[40px] px-5 py-2 bg-[#202C24] text-white rounded-[8px] text-sm font-semibold cursor-pointer"
                >
                  Save Expenditure
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-[#202C24]">Company Expenditures</h4>
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
                <select
                  value={expMonth}
                  onChange={e => setExpMonth(e.target.value)}
                  className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-xs font-medium text-[#202C24]"
                >
                  <option value="ALL">All Months ({allExpenditures.length})</option>
                  {expMonths.map(m => (
                    <option key={m} value={m}>{formatMonthLabel(m)}</option>
                  ))}
                </select>
                <span className="text-sm font-semibold text-[#202C24] tabular-nums">
                  Total: ₹{totalExpenditure.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {filteredExpenditures.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#496B50]">
                No company expenditures recorded yet. Click <strong>+ Add Expenditure</strong> to log one.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                      <th className="py-3 pl-6 pr-3 text-left">Date</th>
                      <th className="py-3 px-3 text-left">Submitted By</th>
                      <th className="py-3 px-3 text-left">Category</th>
                      <th className="py-3 px-3 text-left">Description</th>
                      <th className="py-3 px-3 text-left">Mode</th>
                      <th className="py-3 px-3 text-right">Amount</th>
                      <th className="py-3 pl-3 pr-6 text-right no-print">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EFE5]">
                    {filteredExpenditures.map(exp => (
                      <tr key={exp.id} className="hover:bg-[#E8EFE5]/40 transition-colors">
                        <td className="py-3.5 pl-6 pr-3 whitespace-nowrap font-medium text-[#202C24] tabular-nums">
                          {formatShortDate(exp.date)}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-medium text-[#202C24]">
                          {exp.submittedBy || 'Administrator'}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap font-semibold text-[#202C24]">
                          {exp.category}
                        </td>
                        <td className="py-3.5 px-3 text-[#496B50]">{exp.description}</td>
                        <td className="py-3.5 px-3 whitespace-nowrap text-[#496B50]">{exp.mode}</td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap font-semibold text-[#202C24] tabular-nums">
                          ₹{Number(exp.amount).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap no-print">
                          <button
                            type="button"
                            onClick={() => store.deleteExpenditure(exp.id)}
                            className="text-xs font-medium text-[#B93822] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#202C24]">Company Portfolio</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                <th className="py-3 pl-6 pr-3 text-left whitespace-nowrap">Cycle</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Active</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Closed</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Accounts</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Disbursed</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Principal Recovered</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Interest Earned</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Total Recovered</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Out. Principal</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Out. Interest</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Total Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5]">
              {report.cyclesData.map(c => (
                <tr key={c.cycleId}>
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                    {c.cycleName.replace(/\s*\([^)]*\)/g, '')}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">{c.activeClients}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#496B50]">{c.closedClients}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{c.totalAccounts}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹{c.totalDisbursed.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.totalEmiCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.outstandingPrincipal.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.outstandingInterest.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹{c.totalOutstanding.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{summary.activeLoansCount}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">{summary.closedLoansCount}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">{summary.totalLoansCount}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalDisbursed.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalPrincipal.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{summary.totalInterest.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{summary.totalCollected.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalOutstandingPrincipal.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.totalOutstandingInterest.toLocaleString('en-IN')}</td>
                <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#202C24]">₹{summary.grandTotalOutstanding.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-[#202C24]">Monthly Portfolio</h4>
          <div className="flex items-center gap-2 text-sm w-full sm:w-auto">
            <label htmlFor="reportMonthSelect" className="text-[#496B50] font-medium shrink-0">Month</label>
            <select
              id="reportMonthSelect"
              value={report.selectedMonth}
              onChange={e => setSelectedReportMonth(e.target.value)}
              className="flex-1 sm:flex-initial min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 font-medium text-[#202C24]"
            >
              {report.availableMonths.map(m => (
                <option key={m} value={m}>{formatMonthLabel(m)} ({m})</option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                <th className="py-3 pl-6 pr-3 text-left">Cycle</th>
                <th className="py-3 px-3 text-right">Disbursed</th>
                <th className="py-3 px-3 text-right">Principal Collected</th>
                <th className="py-3 px-3 text-right">Interest Earned</th>
                <th className="py-3 pl-3 pr-6 text-right">Total Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5]">
              {report.currentMonthCycles.map(c => (
                <tr key={c.cycleId}>
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                    {c.cycleName.replace(/\s*\([^)]*\)/g, '')}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">₹{c.disbursedAmount.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{c.principalCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{c.interestCollected.toLocaleString('en-IN')}</td>
                  <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹{c.totalCollected.toLocaleString('en-IN')}</td>
                </tr>
              ))}
              <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{cm.disbursedAmount.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">₹{cm.totalPrincipal.toLocaleString('en-IN')}</td>
                <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">₹{cm.totalInterest.toLocaleString('en-IN')}</td>
                <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">₹{cm.totalCollected.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[#E8EFE5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAccountsView('closed')}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                accountsView === 'closed'
                  ? 'bg-[#202C24] text-white'
                  : 'bg-[#E8EFE5]/60 text-[#496B50] hover:bg-[#E8EFE5]'
              }`}
            >
              Closed Accounts ({report.closedAccounts.length})
            </button>
            <button
              type="button"
              onClick={() => setAccountsView('active')}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                accountsView === 'active'
                  ? 'bg-[#202C24] text-white'
                  : 'bg-[#E8EFE5]/60 text-[#496B50] hover:bg-[#E8EFE5]'
              }`}
            >
              Active Accounts ({(report.activeAccounts || []).length})
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (accountsView === 'closed') {
                  exportToCsv(
                    `closed-accounts-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Loan ID', 'Cycle', 'Borrower', 'Mobile', 'Centre', 'Agent', 'Closed On', 'Principal', 'Interest', 'Total Settled'],
                    report.closedAccounts.map(acc => [
                      acc.loanId,
                      acc.cycleName.replace(/\s*\([^)]*\)/g, ''),
                      acc.clientName,
                      acc.mobile,
                      acc.sectorName,
                      acc.agentName,
                      formatShortDate(acc.closureDate),
                      acc.paidPrincipal,
                      acc.paidInterest,
                      acc.totalPaidAmount,
                    ])
                  );
                } else {
                  exportToCsv(
                    `active-accounts-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Loan ID', 'Cycle', 'Borrower', 'Mobile', 'Centre', 'Agent', 'Disbursed On', 'Paid Weeks', 'Tenure Weeks', 'Weekly EMI', 'Principal', 'Paid Amount', 'Out. Principal', 'Out. Interest', 'Total Outstanding'],
                    (report.activeAccounts || []).map(acc => [
                      acc.loanId,
                      acc.cycleName.replace(/\s*\([^)]*\)/g, ''),
                      acc.clientName,
                      acc.mobile,
                      acc.sectorName,
                      acc.agentName,
                      formatShortDate(acc.disbursedDate),
                      acc.paidWeeks,
                      acc.tenureWeeks,
                      acc.weeklyEmi,
                      acc.principal,
                      acc.totalPaidAmount,
                      acc.outstandingPrincipal,
                      acc.outstandingInterest,
                      acc.totalOutstanding,
                    ])
                  );
                }
              }}
              className="min-h-[34px] px-3 py-1.5 bg-white border border-[#B6C9B2] text-[#202C24] text-xs font-semibold rounded-[8px] cursor-pointer no-print"
            >
              Export Excel
            </button>
            <span className="text-sm text-[#496B50] tabular-nums font-medium">
              {accountsView === 'closed' ? report.closedAccounts.length : (report.activeAccounts || []).length} Accounts
            </span>
          </div>
        </div>
        {accountsView === 'active' ? (
          (report.activeAccounts || []).length === 0 ? (
            <div className="p-8 text-center text-sm text-[#496B50]">No active loan accounts found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                    <th className="py-3 pl-6 pr-3 text-left whitespace-nowrap">Loan ID</th>
                    <th className="py-3 px-3 text-left whitespace-nowrap">Borrower</th>
                    <th className="py-3 px-3 text-left whitespace-nowrap">Centre</th>
                    <th className="py-3 px-3 text-left whitespace-nowrap">Disbursed On</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Progress</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Principal</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Paid</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Out. Principal</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Out. Interest</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Total Outstanding</th>
                    <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap no-print">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EFE5]">
                  {(report.activeAccounts || []).map(acc => {
                    const fullLoan = (state?.loans || []).find(l => l.id === acc.loanId);
                    return (
                    <tr key={acc.loanId} className="hover:bg-[#E8EFE5]/40 transition-colors">
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                        <div className="font-semibold text-[#202C24] tabular-nums">{acc.loanId}</div>
                        <div className="text-xs text-[#496B50]">{acc.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-[#202C24]">{acc.clientName}</div>
                        <div className="text-xs text-[#496B50] tabular-nums">{acc.mobile}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-medium text-[#202C24]">{acc.sectorName}</div>
                        <div className="text-xs text-[#496B50]">{acc.agentName}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                        {formatShortDate(acc.disbursedDate)}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-[#496B50] font-medium">
                        {acc.paidWeeks}/{acc.tenureWeeks} wks
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#202C24]">
                        ₹{acc.principal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                        ₹{acc.totalPaidAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                        ₹{acc.outstandingPrincipal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                        ₹{acc.outstandingInterest.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#202C24]">
                        ₹{acc.totalOutstanding.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap no-print">
                        {fullLoan && (
                          <button
                            type="button"
                            onClick={() => setForceCloseLoanTarget(fullLoan)}
                            className="px-3 py-1.5 rounded-[8px] bg-[#202C24] hover:bg-[#496B50] text-white text-xs font-semibold cursor-pointer"
                          >
                            Force Close
                          </button>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : report.closedAccounts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#496B50]">No closed loan accounts recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Loan ID</th>
                  <th className="py-3 px-3 text-left">Borrower</th>
                  <th className="py-3 px-3 text-left">Centre</th>
                  <th className="py-3 px-3 text-left">Closed On</th>
                  <th className="py-3 px-3 text-right">Principal</th>
                  <th className="py-3 px-3 text-right">Interest</th>
                  <th className="py-3 pl-3 pr-6 text-right">Total Settled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {report.closedAccounts.map(acc => (
                  <tr key={acc.loanId}>
                    <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                      <div className="font-semibold text-[#202C24] tabular-nums">{acc.loanId}</div>
                      <div className="text-xs text-[#496B50]">{acc.cycleName.replace(/\s*\([^)]*\)/g, '')}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-semibold text-[#202C24]">{acc.clientName}</div>
                      <div className="text-xs text-[#496B50] tabular-nums">{acc.mobile}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-[#202C24]">{acc.sectorName}</div>
                      <div className="text-xs text-[#496B50]">{acc.agentName}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums font-medium text-[#202C24]">
                      {formatShortDate(acc.closureDate)}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#202C24]">
                      ₹{acc.paidPrincipal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                      ₹{acc.paidInterest.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap tabular-nums font-semibold text-[#496B50]">
                      ₹{acc.totalPaidAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </>
      )}
      <ForceCloseModal
        loan={forceCloseLoanTarget}
        onClose={() => setForceCloseLoanTarget(null)}
        onConfirm={({ loanId, mode, referenceId, remarks }) => {
          try {
            const res = store.forecloseLoan({ loanId, mode, referenceId, remarks });
            setForceCloseLoanTarget(null);
            if (showToast) {
              showToast(
                `Loan ${loanId} force closed! Settled ₹${res.totalSettlementAmount.toLocaleString('en-IN')} (${res.closureCertificateNo}).`,
                'success'
              );
            }
          } catch (err) {
            if (showToast) showToast(`Error: ${err.message}`, 'error');
          }
        }}
      />
    </div>
  );
}
