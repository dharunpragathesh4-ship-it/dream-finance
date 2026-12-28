import React, { useState } from 'react';
import { formatShortDate } from '../../utils/formatters.js';
import SelectMenu from '../SelectMenu.jsx';

const CATEGORY_OPTIONS = [
  { value: 'Travel & Fuel', label: 'Travel & Fuel' },
  { value: 'Stationery & Printing', label: 'Stationery & Printing' },
  { value: 'Office Rent', label: 'Office Rent' },
  { value: 'Utilities & Internet', label: 'Utilities & Internet' },
  { value: 'Miscellaneous', label: 'Miscellaneous' },
  { value: 'Others', label: 'Others' },
];

const MODE_OPTIONS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'Bank Transfer', label: 'Bank Transfer' },
];

export default function AgentExpensesTab({ state, store, agent, showToast }) {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('Travel & Fuel');
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState('Cash');
  const [amount, setAmount] = useState('');

  const agentExpenses = (state.expenditures || [])
    .filter(e => e.agentId === agent.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalAmount = agentExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalCategory = category === 'Others' ? (customCategory.trim() || 'Others') : category;
    try {
      store.addExpenditure({
        date,
        category: finalCategory,
        description,
        mode,
        amount,
        agentId: agent.id,
        agentName: agent.name,
      });
      setCustomCategory('');
      setDescription('');
      setAmount('');
      setShowForm(false);
      if (showToast) showToast('Expense submitted to company expenditure report.', 'success');
    } catch (err) {
      if (showToast) showToast(`Error: ${err.message}`, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[#202C24]">
            Expenses
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowForm(prev => !prev)}
            className="px-4 py-2 bg-[#202C24] hover:bg-[#496B50] text-white text-sm font-semibold rounded-[8px] transition-colors cursor-pointer"
          >
            {showForm ? 'Close' : '+ Upload Expense'}
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-[16px] border border-[#B6C9B2] p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                Category
              </label>
              <SelectMenu value={category} onChange={setCategory} options={CATEGORY_OPTIONS} />
              {category === 'Others' && (
                <input
                  type="text"
                  required
                  value={customCategory}
                  onChange={e => setCustomCategory(e.target.value)}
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
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Expense details"
                className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                Mode
              </label>
              <SelectMenu value={mode} onChange={setMode} options={MODE_OPTIONS} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.04em] text-[#496B50] mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-white border border-[#B6C9B2] rounded-[8px] px-3 py-2 text-[#202C24] tabular-nums"
              />
            </div>
          </div>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="w-full sm:w-auto min-h-[40px] px-4 py-2 border border-[#B6C9B2] rounded-[8px] text-sm font-medium text-[#496B50] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[40px] px-5 py-2 bg-[#202C24] text-white rounded-[8px] text-sm font-semibold cursor-pointer"
            >
              Submit Expense
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-[16px] border border-[#B6C9B2] overflow-hidden">
        {agentExpenses.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#496B50]">
            No expenses uploaded yet. Click <strong>+ Upload Expense</strong> to submit one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#E8EFE5]/70 text-[#496B50] uppercase text-xs tracking-wider border-b border-[#E8EFE5]">
                  <th className="py-3 pl-5 pr-3 text-left">Date</th>
                  <th className="py-3 px-3 text-left">Category</th>
                  <th className="py-3 px-3 text-left">Description</th>
                  <th className="py-3 px-3 text-left">Mode</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {agentExpenses.map(exp => (
                  <tr key={exp.id} className="hover:bg-[#E8EFE5]/40 transition-colors">
                    <td className="py-3 pl-5 pr-3 whitespace-nowrap font-medium text-[#202C24] tabular-nums">
                      {formatShortDate(exp.date)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-semibold text-[#202C24]">
                      {exp.category}
                    </td>
                    <td className="py-3 px-3 text-[#496B50]">{exp.description}</td>
                    <td className="py-3 px-3 whitespace-nowrap text-[#496B50]">{exp.mode}</td>
                    <td className="py-3 px-3 text-right whitespace-nowrap font-semibold text-[#202C24] tabular-nums">
                      ₹{Number(exp.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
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
  );
}
