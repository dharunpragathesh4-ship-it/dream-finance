import React, { useState } from 'react';
import { exportToCsv, formatMonthLabel, formatShortDate } from '../../utils/formatters.js';

export default function AdminNetProfitSection({ store, showToast }) {
  const [periodType, setPeriodType] = useState('Monthly');
  const [financialYear, setFinancialYear] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const report = store.getNetProfitReport({
    periodType,
    financialYear,
    startDate,
    endDate,
  });

  const formatSignedCurrency = (val) => {
    const num = Number(val || 0);
    const abs = Math.abs(num).toLocaleString('en-IN');
    return num < 0 ? `-₹${abs}` : `₹${abs}`;
  };

  const formatPeriodLabel = (key) => {
    if (periodType === 'Monthly') return formatMonthLabel(key);
    if (periodType === 'FY') return `FY ${key}`;
    return key;
  };

  const handleSaveSnapshot = () => {
    try {
      const periodKey = financialYear !== 'ALL'
        ? financialYear
        : (report.rows[0]?.periodKey || new Date().toISOString().slice(0, 7));
      store.saveFinancialReportSnapshot({
        reportType: 'NET_PROFIT',
        periodType: financialYear !== 'ALL' ? 'FY' : periodType,
        periodKey,
        startDate,
        endDate,
        notes: `${periodType} Net Profit Snapshot`,
      });
      if (showToast) showToast(`Saved Net Profit record for ${periodKey}.`, 'success');
    } catch (err) {
      if (showToast) showToast(`Error: ${err.message}`, 'error');
    }
  };

  const handleExportExcel = () => {
    const headers = [
      'Period',
      'Total Interest Recovered (₹)',
      'Total Company Expenses (₹)',
      'Bad Debt Losses (Overdue Loans) (₹)',
      'Net Profit (₹)',
    ];
    const rows = report.rows.map(r => [
      formatPeriodLabel(r.periodKey),
      r.interestRecovered,
      r.totalCompanyExpenses,
      r.badDebtLosses,
      r.netProfit,
    ]);
    rows.push([
      'Total',
      report.summary.totalInterestRecovered,
      report.summary.totalCompanyExpenses,
      report.summary.badDebtLosses,
      report.summary.netProfit,
    ]);
    exportToCsv(`net-profit-report-${periodType.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-[20px] border border-[#B6C9B2] p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4 no-print">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
              Period
            </label>
            <select
              value={periodType}
              onChange={e => setPeriodType(e.target.value)}
              className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-sm font-medium text-[#202C24]"
            >
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Yearly">Yearly</option>
              <option value="FY">Financial Year</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
              Financial Year
            </label>
            <select
              value={financialYear}
              onChange={e => setFinancialYear(e.target.value)}
              className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-sm font-medium text-[#202C24]"
            >
              <option value="ALL">All Financial Years</option>
              {report.availableFinancialYears.map(fy => (
                <option key={fy} value={fy}>FY {fy}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
              From Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-sm text-[#202C24]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
              To Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-sm text-[#202C24]"
            />
          </div>
          {(startDate || endDate || financialYear !== 'ALL') && (
            <button
              type="button"
              onClick={() => { setFinancialYear('ALL'); setStartDate(''); setEndDate(''); }}
              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#496B50] border border-[#B6C9B2] rounded-[8px] cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="min-h-[38px] px-3.5 py-2 bg-white border border-[#B6C9B2] text-[#202C24] text-xs sm:text-sm font-semibold rounded-[8px] cursor-pointer"
          >
            Export Excel
          </button>
          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="min-h-[38px] px-3.5 py-2 bg-[#496B50] text-white text-xs sm:text-sm font-semibold rounded-[8px] cursor-pointer"
          >
            Save Snapshot
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">Total Interest Recovered</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#496B50] tabular-nums">
            ₹{report.summary.totalInterestRecovered.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">Total Company Expenses</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#202C24] tabular-nums">
            ₹{report.summary.totalCompanyExpenses.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">
            Bad Debt Losses (Overdue)
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#B93822] tabular-nums">
            ₹{report.summary.badDebtLosses.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">Net Profit</p>
          <p
            className={`mt-1.5 text-2xl font-semibold tabular-nums ${
              report.summary.netProfit < 0 ? 'text-[#B93822]' : 'text-[#496B50]'
            }`}
          >
            {formatSignedCurrency(report.summary.netProfit)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFE5] flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#202C24]">{periodType} Net Profit Breakdown</h4>
        </div>
        {report.rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#496B50]">
            No interest, expense, or overdue loan loss records found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Period</th>
                  <th className="py-3 px-3 text-right">Interest Recovered</th>
                  <th className="py-3 px-3 text-right">Company Expenses</th>
                  <th className="py-3 px-3 text-right">Bad Debt Losses</th>
                  <th className="py-3 pl-3 pr-6 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {report.rows.map(r => (
                  <tr key={r.periodKey} className="hover:bg-[#E8EFE5]/40 transition-colors">
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                      {formatPeriodLabel(r.periodKey)}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">
                      ₹{r.interestRecovered.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">
                      ₹{r.totalCompanyExpenses.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#B93822]">
                      ₹{r.badDebtLosses.toLocaleString('en-IN')}
                    </td>
                    <td
                      className={`py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold ${
                        r.netProfit < 0 ? 'text-[#B93822]' : 'text-[#496B50]'
                      }`}
                    >
                      {formatSignedCurrency(r.netProfit)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#E8EFE5]/45 border-t border-[#B6C9B2]">
                  <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24]">Total</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">
                    ₹{report.summary.totalInterestRecovered.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#202C24]">
                    ₹{report.summary.totalCompanyExpenses.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#B93822]">
                    ₹{report.summary.badDebtLosses.toLocaleString('en-IN')}
                  </td>
                  <td
                    className={`py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold ${
                      report.summary.netProfit < 0 ? 'text-[#B93822]' : 'text-[#496B50]'
                    }`}
                  >
                    {formatSignedCurrency(report.summary.netProfit)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFE5] flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#202C24]">Overdue Loans — Computed Bad Debt Losses</h4>
          <span className="text-xs font-medium text-[#496B50] tabular-nums">
            {report.badDebtRecords.length} Overdue {report.badDebtRecords.length === 1 ? 'Loan' : 'Loans'}
          </span>
        </div>
        {report.badDebtRecords.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#496B50]">No overdue loans found for the selected period.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Earliest Overdue</th>
                  <th className="py-3 px-3 text-left">Loan ID</th>
                  <th className="py-3 px-3 text-left">Borrower</th>
                  <th className="py-3 px-3 text-left">FY</th>
                  <th className="py-3 px-3 text-left">Overdue Details</th>
                  <th className="py-3 pl-3 pr-6 text-right">Loss Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {report.badDebtRecords.map(bd => (
                  <tr key={bd.id} className="hover:bg-[#E8EFE5]/40 transition-colors">
                    <td className="py-3 pl-6 pr-3 whitespace-nowrap font-medium text-[#202C24] tabular-nums">
                      {formatShortDate(bd.recognizedDate)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-semibold text-[#202C24] tabular-nums">
                      {bd.loanId}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-[#202C24]">{bd.clientName}</td>
                    <td className="py-3 px-3 whitespace-nowrap text-[#496B50] tabular-nums">{bd.financialYear}</td>
                    <td className="py-3 px-3 text-[#496B50]">{bd.reason}</td>
                    <td className="py-3 pl-3 pr-6 text-right whitespace-nowrap font-semibold text-[#B93822] tabular-nums">
                      ₹{Number(bd.amount).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {report.history.length > 0 && (
        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5] flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#202C24]">Historical Net Profit Reports</h4>
            <span className="text-xs font-medium text-[#496B50] tabular-nums">{report.history.length} Saved</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Period</th>
                  <th className="py-3 px-3 text-left">Type</th>
                  <th className="py-3 px-3 text-right">Interest</th>
                  <th className="py-3 px-3 text-right">Expenses</th>
                  <th className="py-3 px-3 text-right">Bad Debt</th>
                  <th className="py-3 pl-3 pr-6 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {report.history.map(h => (
                  <tr key={h.id}>
                    <td className="py-3 pl-6 pr-3 font-semibold text-[#202C24]">{h.periodKey}</td>
                    <td className="py-3 px-3 text-[#496B50]">{h.periodType}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#496B50]">
                      ₹{Number(h.interestRecovered || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#202C24]">
                      ₹{Number(h.totalCompanyExpenses || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#B93822]">
                      ₹{Number(h.badDebtLosses || 0).toLocaleString('en-IN')}
                    </td>
                    <td
                      className={`py-3 pl-3 pr-6 text-right tabular-nums font-semibold ${
                        Number(h.netProfit || 0) < 0 ? 'text-[#B93822]' : 'text-[#496B50]'
                      }`}
                    >
                      {formatSignedCurrency(h.netProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
