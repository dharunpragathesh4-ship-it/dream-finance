import React, { useState } from 'react';
import { exportToCsv, formatShortDate } from '../../utils/formatters.js';

export default function AdminCapitalProfitabilitySection({ store, showToast }) {
  const [selectedFy, setSelectedFy] = useState('');

  const data = store.getAnnualCapitalProfitability({
    financialYear: selectedFy || undefined,
  });

  const handleSaveSnapshot = () => {
    try {
      store.saveFinancialReportSnapshot({
        reportType: 'ANNUAL_CAPITAL',
        periodType: 'FY',
        periodKey: data.selectedFinancialYear,
        startDate: data.startDate,
        endDate: data.endDate,
        notes: `FY ${data.selectedFinancialYear}`,
      });
      if (showToast) showToast(`Saved yearly record for FY ${data.selectedFinancialYear}.`, 'success');
    } catch (err) {
      if (showToast) showToast(`Error: ${err.message}`, 'error');
    }
  };

  const handleExportExcel = () => {
    const headers = [
      'Financial Year',
      'Period Start',
      'Period End',
      'Total Capital (₹)',
      '12-Month Interest Recovered (₹)',
      'Annual Interest Return (%)',
    ];
    const rows = (data.yearlyRows || []).map(r => [
      `FY ${r.financialYear}`,
      r.startDate,
      r.endDate,
      r.totalCapital,
      r.interestRecovered12M,
      `${r.annualInterestReturnPct.toFixed(2)}%`,
    ]);
    exportToCsv(`annual-capital-profitability-${data.selectedFinancialYear}.csv`, headers, rows);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-[20px] border border-[#B6C9B2] p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4 no-print">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#496B50] mb-1">
              Financial Year
            </label>
            <select
              value={selectedFy || data.selectedFinancialYear}
              onChange={e => setSelectedFy(e.target.value)}
              className="min-h-[38px] bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-1.5 text-sm font-medium text-[#202C24]"
            >
              {data.availableFinancialYears.map(fy => (
                <option key={fy} value={fy}>FY {fy}</option>
              ))}
            </select>
          </div>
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
            Save Yearly Record
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">Total Capital</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#202C24] tabular-nums">
            ₹{data.totalCapital.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-[#496B50]">As of {formatShortDate(data.endDate)}</p>
        </div>

        <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">12-Month Interest Recovered</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#496B50] tabular-nums">
            ₹{data.interestRecovered12M.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-[#496B50]">
            {formatShortDate(data.startDate)} – {formatShortDate(data.endDate)}
          </p>
        </div>

        <div className="bg-white rounded-[16px] border border-[#B6C9B2] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#496B50]">Annual Interest Return (%)</p>
          <p
            className={`mt-1.5 text-2xl font-semibold tabular-nums ${
              data.annualInterestReturnPct > 0 ? 'text-[#496B50]' : 'text-[#202C24]'
            }`}
          >
            {data.annualInterestReturnPct.toFixed(2)}%
          </p>
          <p className="mt-1 text-xs text-[#496B50]">FY {data.selectedFinancialYear}</p>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFE5] flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#202C24]">Yearly Capital Profitability Table</h4>
          <span className="text-xs font-medium text-[#496B50] tabular-nums">
            {(data.yearlyRows || []).length} {(data.yearlyRows || []).length === 1 ? 'Year' : 'Years'}
          </span>
        </div>
        {(data.yearlyRows || []).length === 0 ? (
          <div className="p-8 text-center text-sm text-[#496B50]">No yearly data available yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Financial Year</th>
                  <th className="py-3 px-3 text-left">Period Range</th>
                  <th className="py-3 px-3 text-right">Total Capital</th>
                  <th className="py-3 px-3 text-right">12-Month Interest Recovered</th>
                  <th className="py-3 pl-3 pr-6 text-right">Annual Interest Return (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {data.yearlyRows.map(r => (
                  <tr
                    key={r.financialYear}
                    className={`hover:bg-[#E8EFE5]/40 transition-colors ${
                      r.financialYear === data.selectedFinancialYear ? 'bg-[#E8EFE5]/25' : ''
                    }`}
                  >
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-[#202C24] whitespace-nowrap">
                      FY {r.financialYear}
                    </td>
                    <td className="py-3.5 px-3 text-[#496B50] whitespace-nowrap tabular-nums">
                      {formatShortDate(r.startDate)} – {formatShortDate(r.endDate)}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#202C24]">
                      ₹{Number(r.totalCapital || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#496B50]">
                      ₹{Number(r.interestRecovered12M || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">
                      {Number(r.annualInterestReturnPct || 0).toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data.history.length > 0 && (
        <div className="bg-white rounded-[20px] border border-[#B6C9B2] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E8EFE5] flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#202C24]">Saved Yearly Records</h4>
            <span className="text-xs font-medium text-[#496B50] tabular-nums">{data.history.length} Saved</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-6 pr-3 text-left">Period</th>
                  <th className="py-3 px-3 text-left">Range</th>
                  <th className="py-3 px-3 text-right">Total Capital</th>
                  <th className="py-3 px-3 text-right">Interest Recovered</th>
                  <th className="py-3 pl-3 pr-6 text-right">Annual Return</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {data.history.map(h => (
                  <tr key={h.id}>
                    <td className="py-3 pl-6 pr-3 font-semibold text-[#202C24]">FY {h.periodKey}</td>
                    <td className="py-3 px-3 text-[#496B50] tabular-nums">
                      {formatShortDate(h.startDate)} – {formatShortDate(h.endDate)}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-medium text-[#202C24]">
                      ₹{Number(h.totalCapital || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#496B50]">
                      ₹{Number(h.interestRecovered || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right tabular-nums font-semibold text-[#496B50]">
                      {Number(h.annualInterestReturnPct || 0).toFixed(2)}%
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
