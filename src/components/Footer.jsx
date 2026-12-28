import React from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Footer() {
  const { state } = useApp();
  const settings = state?.settings || {};
  const helpline = '+91 63807 63017';
  const email = settings.email || 'contact@dreamfinancerms.com';
  const address = settings.branchAddress || '';
  const regNo = settings.regNo || '';

  return (
    <footer id="appFooter" className="no-print bg-white border-t border-[#B6C9B2] py-5 sm:py-6 text-center text-xs text-[#496B50]">
      <div className="max-w-7xl mx-auto px-4 space-y-2 flex flex-col items-center">
        <p id="footerText" className="font-semibold text-[#202C24]">
          {settings.companyName || 'Dream Finance System'} © 2026
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[#496B50]">
          <span className="inline-flex flex-wrap items-center justify-center gap-1">
            <span>Customer Care &amp; Enquiry:</span>
            <a href="tel:+916380763017" className="font-semibold text-[#202C24] hover:underline tabular-nums py-1">
              {helpline}
            </a>
          </span>
          <span className="inline-flex flex-wrap items-center justify-center gap-1 break-all sm:break-normal">
            <span>Email:</span>
            <a href={`mailto:${email}`} className="font-medium text-[#202C24] hover:underline py-1">
              {email}
            </a>
          </span>
          {regNo && <span>Reg No: {regNo}</span>}
        </div>
        {address && <p className="text-[11px] text-[#496B50]/90 max-w-xl break-words">{address}</p>}
      </div>
    </footer>
  );
}
