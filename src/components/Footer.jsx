import React from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Footer() {
  const { isAuthenticated } = useApp();

  if (!isAuthenticated) return null;

  return (
    <footer id="appFooter" className="no-print bg-white border-t border-[#B6C9B2] py-6 text-center text-xs text-[#496B50]">
      <div className="max-w-7xl mx-auto px-4 space-y-2 flex flex-col items-center">
        <p id="footerText" className="font-semibold text-[#202C24]">
          Dream Finance System © 2026.
        </p>
      </div>
    </footer>
  );
}
