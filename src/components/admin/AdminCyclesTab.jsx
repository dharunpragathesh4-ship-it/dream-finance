import React from 'react';

export default function AdminCyclesTab({ state, onOpenAddCycleModal }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#202C24]">Loan Cycles Configuration</h3>
        </div>
        <button
          type="button"
          onClick={onOpenAddCycleModal}
          className="px-4 py-2 bg-[#202C24] text-white text-sm font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
        >
          <span>+ Add Custom Cycle</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {state.loanCycles.map(cycle => (
          <div key={cycle.id} className="bg-white rounded-[20px] p-4 sm:p-6 border border-[#B6C9B2]">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-lg sm:text-xl font-semibold text-[#202C24]">{cycle.name}</h4>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E8EFE5] text-[#496B50] text-xs font-semibold tabular-nums">
                {cycle.tenureWeeks} wks
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4 p-3 sm:p-4 bg-[#E8EFE5]/70 rounded-[12px] border border-[#E8EFE5] text-xs sm:text-sm">
              <div>
                <span className="text-[#496B50] font-medium">Principal:</span>
                <p className="text-base sm:text-lg font-semibold text-[#202C24] tabular-nums">₹{cycle.principal.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-[#496B50] font-medium">Total Interest:</span>
                <p className="text-base sm:text-lg font-semibold text-[#496B50] tabular-nums">₹{cycle.interest.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-[#496B50] font-medium">Total Repayable:</span>
                <p className="text-base sm:text-lg font-semibold text-[#496B50] tabular-nums">₹{cycle.totalRepayable.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <span className="text-[#496B50] font-medium">Weekly EMI:</span>
                <p className="text-base sm:text-lg font-semibold text-[#202C24] tabular-nums">₹{cycle.weeklyEmi}/wk</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
