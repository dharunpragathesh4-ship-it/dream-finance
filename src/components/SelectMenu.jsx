import React, { useEffect, useRef, useState } from 'react';

export default function SelectMenu({ value, onChange, options, placeholder = 'Select...' }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selected = options.find(opt => opt.value === value);

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full min-h-[40px] bg-white border rounded-[10px] px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          open ? 'border-[#496B50] ring-1 ring-[#496B50]/30' : 'border-[#B6C9B2] hover:border-[#496B50]'
        }`}
      >
        <span className={selected ? 'text-[#202C24] font-medium truncate' : 'text-[#496B50] truncate'}>
          {selected ? selected.label : placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-[#496B50] shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1.5 w-full bg-white rounded-[12px] border border-[#B6C9B2] shadow-lg shadow-[#202C24]/10 p-1.5 max-h-60 overflow-y-auto space-y-0.5"
        >
          {options.map(opt => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full min-h-[40px] text-left px-3 py-2 rounded-[8px] text-sm transition-colors flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-[#202C24] text-white font-semibold'
                      : 'text-[#202C24] hover:bg-[#E8EFE5] font-medium'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <span className="text-xs ml-2">✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
