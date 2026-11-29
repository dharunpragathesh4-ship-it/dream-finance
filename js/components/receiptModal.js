// Dream Finance System - Official Repayment Receipt & Loan Closure Certificate Modal

const ReceiptComponent = {
  // Render Receipt Modal HTML
  renderReceiptModal(receipt) {
    if (!receipt) return '';

    const denominationsHtml = receipt.denominations ? `
      <div class="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs">
        <p class="font-bold text-amber-900 mb-1 flex items-center gap-1">
          <span>${I18n.t('agent.denomTitle')}</span>
        </p>
        <div class="grid grid-cols-4 gap-2 text-gray-700">
          ${Object.entries(receipt.denominations)
            .filter(([_, count]) => Number(count) > 0)
            .map(([denom, count]) => `
              <div class="bg-white px-2 py-1 rounded border border-amber-200">
                ₹${denom} × <span class="font-semibold">${count}</span> = ₹${Number(denom) * Number(count)}
              </div>
            `).join('')}
        </div>
      </div>
    ` : '';

    return `
      <div id="receiptModalBackdrop" role="dialog" aria-modal="true" aria-labelledby="receiptModalTitle" onclick="if(event.target===this)ReceiptComponent.closeReceiptModal()" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-lg shadow-2xl max-w-xl w-full border border-[#B6C9B2] overflow-hidden transform transition-all my-8">
          
          <!-- Top Toolbar (Non-printable) -->
          <div class="no-print bg-[#202C24] text-white px-6 py-3 flex items-center justify-between border-b border-[#496B50]/40">
            <span id="receiptModalTitle" class="text-xs font-semibold tracking-wider uppercase text-[#E8EFE5] flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-[#B6C9B2]" aria-hidden="true"></span>
              ${I18n.t('receipt.officialHeader')}
            </span>
            <div class="flex items-center gap-2">
              <button type="button" onclick="ReceiptComponent.printReceipt()" class="px-3 py-1.5 bg-[#496B50] hover:bg-[#E8EFE5] hover:text-[#202C24] text-white text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors">
                ${I18n.t('receipt.printSavePdf')}
              </button>
              <button type="button" aria-label="${I18n.t('common.close')}" onclick="ReceiptComponent.closeReceiptModal()" class="p-1.5 text-[#B6C9B2] hover:text-white rounded-md transition-colors">
                ✕
              </button>
            </div>
          </div>

          <!-- Printable Receipt Sheet -->
          <div id="printableReceiptArea" class="p-6 md:p-8 bg-white text-slate-800">
            <!-- Company Header with Official Logo -->
            <div class="text-center pb-4 border-b-2 border-dashed border-slate-300">
              <img src="assets/logo.png" alt="Dream Finance Logo" class="w-20 h-20 mx-auto object-contain mb-2.5">
              <h2 class="text-xl font-black text-slate-900 tracking-tight">${I18n.t('receipt.companyName')}</h2>
              <p class="text-xs text-slate-500 font-medium">${I18n.t('receipt.branchTag')}</p>
              <p class="text-[11px] text-slate-400 mt-0.5">Reg No: TN-RMS-MFI-2023-8941 | 14/B, Railway Feeder Road, Rameswaram</p>
            </div>

            <!-- Receipt Meta Bar -->
            <div class="flex justify-between items-center py-3 border-b border-slate-200 text-xs">
              <div>
                <span class="text-slate-400">${I18n.t('receipt.receiptNo')}:</span>
                <span class="font-mono font-bold text-cyan-950 text-sm ml-1">${receipt.receiptNumber}</span>
              </div>
              <div class="text-right">
                <span class="text-slate-400">${I18n.t('receipt.dateTime')}:</span>
                <span class="font-medium text-slate-700 ml-1">${receipt.paymentDate}</span>
              </div>
            </div>

            <!-- Client & Loan Info Grid -->
            <div class="grid grid-cols-2 gap-4 py-4 text-xs border-b border-slate-200">
              <div class="space-y-1">
                <p class="text-slate-400 font-medium">${I18n.t('receipt.borrowerName')}</p>
                <p class="text-sm font-bold text-slate-900">${receipt.clientName}</p>
                <p class="text-slate-600">ID: <span class="font-mono">${receipt.clientId}</span></p>
                <p class="text-slate-600">Mobile: +91 ${receipt.clientMobile}</p>
                <p class="text-slate-600">${I18n.t('receipt.sector')}: <span class="font-semibold text-slate-800">${receipt.sectorName}</span></p>
              </div>
              <div class="space-y-1 text-right">
                <p class="text-slate-400 font-medium">${I18n.t('receipt.loanId')}</p>
                <p class="text-sm font-bold text-slate-900">${receipt.loanId}</p>
                <p class="text-slate-600">${I18n.t('receipt.instalment')}: <span class="font-bold text-cyan-900">Week ${receipt.weekNumber}</span></p>
                <p class="text-slate-600">${I18n.t('receipt.paymentMode')}: <span class="font-bold uppercase text-emerald-700">${receipt.mode}</span></p>
                <p class="text-slate-600">Ref / Txn ID: <span class="font-mono font-medium">${receipt.referenceId}</span></p>
              </div>
            </div>

            <!-- Payment Breakdown Table -->
            <div class="py-4 border-b border-slate-200">
              <table class="w-full text-xs">
                <thead>
                  <tr class="text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-100">
                    <th class="text-left pb-2">${I18n.t('common.actions')}</th>
                    <th class="text-right pb-2">${I18n.t('common.amount')} (INR)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 font-medium">
                  <tr>
                    <td class="py-2 text-slate-700">${I18n.t('receipt.principalComponent')}</td>
                    <td class="py-2 text-right font-mono text-slate-900">₹${receipt.principalPart}.00</td>
                  </tr>
                  <tr>
                    <td class="py-2 text-slate-700">${I18n.t('receipt.interestComponent')}</td>
                    <td class="py-2 text-right font-mono text-slate-900">₹${receipt.interestPart}.00</td>
                  </tr>
                  <tr class="bg-cyan-50/50 font-bold text-sm">
                    <td class="py-2.5 px-2 text-cyan-950">${I18n.t('receipt.amountReceived')}</td>
                    <td class="py-2.5 px-2 text-right font-mono text-cyan-950 text-base">₹${receipt.amount}.00</td>
                  </tr>
                </tbody>
              </table>
              ${denominationsHtml}
            </div>

            <!-- Signatures & Verification Stamp -->
            <div class="pt-5 flex justify-between items-end text-xs">
              <div class="text-center">
                <div class="h-10 flex items-center justify-center">
                  <div class="w-20 h-8 border border-emerald-600 rounded-full flex items-center justify-center text-[10px] text-emerald-700 font-bold rotate-[-6deg] uppercase tracking-wider bg-emerald-50">
                    ✓ VERIFIED
                  </div>
                </div>
                <p class="text-[11px] font-semibold text-slate-700 mt-1">${receipt.agentName}</p>
                <p class="text-[10px] text-slate-400">${I18n.t('receipt.collectingAgent')} (${receipt.agentId})</p>
              </div>

              <div class="text-right">
                <div class="text-[10px] text-slate-400 space-y-0.5">
                  <p>${I18n.t('receipt.zeroFeeNote')}</p>
                  <p class="text-emerald-600 font-semibold">● WhatsApp Ack: ${receipt.whatsappStatus || 'Sent'}</p>
                  <p class="font-mono text-[9px] text-slate-400">HASH: ${btoa(receipt.receiptNumber + receipt.amount).substring(0, 16)}</p>
                </div>
              </div>
            </div>

          </div>

          <!-- Footer Actions (Non-printable) -->
          <div class="no-print bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button onclick="ReceiptComponent.openWhatsAppAck('${receipt.receiptNumber}')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors shadow">
              <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg>
              ${I18n.t('receipt.shareWhatsApp')}
            </button>
            <button onclick="ReceiptComponent.closeReceiptModal()" class="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold rounded-xl transition-colors">
              ${I18n.t('common.close')}
            </button>
          </div>

        </div>
      </div>
    `;
  },

  // Render Loan Closure Certificate Modal
  renderClosureCertificate(loan) {
    if (!loan) return '';
    return `
      <div id="closureModalBackdrop" role="dialog" aria-modal="true" aria-labelledby="closureModalTitle" onclick="if(event.target===this)this.remove()" class="fixed inset-0 bg-[#202C24]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
        <div class="bg-white rounded-lg shadow-2xl max-w-xl w-full border border-[#B6C9B2] overflow-hidden my-8">
          <div class="no-print bg-[#202C24] text-white px-6 py-3 flex items-center justify-between border-b border-[#496B50]/40">
            <span id="closureModalTitle" class="text-xs font-semibold tracking-wider uppercase text-[#E8EFE5]">
              ${I18n.t('receipt.nocTitle')}
            </span>
            <div class="flex items-center gap-2">
              <button type="button" onclick="window.print()" class="px-3 py-1.5 bg-[#496B50] hover:bg-[#E8EFE5] hover:text-[#202C24] text-white text-xs font-medium rounded-md transition-colors">
                ${I18n.t('receipt.printCertificate')}
              </button>
              <button type="button" aria-label="${I18n.t('common.close')}" onclick="document.getElementById('closureModalBackdrop').remove()" class="p-1.5 text-[#B6C9B2] hover:text-white rounded-md transition-colors">✕</button>
            </div>
          </div>

          <div class="p-8 bg-white text-[#202C24] border-4 border-double border-[#B6C9B2] m-4 rounded-lg">
            <div class="text-center space-y-1 pb-4 border-b border-[#B6C9B2]">
              <img src="assets/logo.png" alt="Dream Finance Logo" class="w-20 h-20 mx-auto object-contain mb-2">
              <h2 class="text-xl font-bold text-[#202C24] uppercase tracking-widest">${I18n.t('receipt.companyName')}</h2>
              <p class="text-xs text-[#496B50] font-semibold">${I18n.t('receipt.nocSubtitle')}</p>
              <p class="text-[10px] text-[#496B50] tabular-nums">${I18n.t('receipt.nocCertNo')}: <span class="font-semibold text-[#202C24]">${loan.closureCertificateNo || 'DFC-CLS-2026-0044'}</span></p>
            </div>

            <div class="py-6 text-xs text-[#202C24] leading-relaxed text-center space-y-3">
              <p>${I18n.t('receipt.nocCertifyText')}</p>
              <p class="text-base font-bold text-[#202C24] uppercase tracking-wide">${loan.clientName}</p>
              <p class="tabular-nums">Borrower ID: <span class="font-semibold">${loan.clientId}</span> · ${I18n.t('common.sector')}: <span class="font-semibold">${loan.sectorId}</span></p>
              <div class="bg-[#E8EFE5] border border-[#B6C9B2] p-3 rounded-lg max-w-md mx-auto my-3 text-[#202C24] tabular-nums">
                <p class="font-bold">${I18n.t('receipt.nocSettledHeader')}</p>
                <p class="text-[11px] mt-0.5">Loan ID: <span>${loan.id}</span> · ${loan.cycleName.replace(' (Micro-Support)', '')}</p>
                <p class="text-[11px]">${I18n.t('client.totalPrincipalRepaid')} ₹${Number(loan.principal).toLocaleString('en-IN')} · ${I18n.t('client.totalInterestPaid')} ₹${Number(loan.interest).toLocaleString('en-IN')}</p>
                <p class="text-[11px] font-bold text-[#496B50] mt-1">${I18n.t('receipt.nocZeroDue')}</p>
              </div>
              <p class="text-[11px] text-[#496B50]">
                ${I18n.t('receipt.nocDisciplineText')}
              </p>
            </div>

            <div class="pt-6 border-t border-[#B6C9B2] flex justify-between items-end text-xs">
              <div class="text-center">
                <p class="font-bold text-[#202C24]">Rameswaram Branch</p>
                <p class="text-[10px] text-[#496B50]">${I18n.t('receipt.branchSealSignature')}</p>
              </div>
              <div class="text-center">
                <div class="w-16 h-16 rounded-full border-2 border-dashed border-[#496B50] flex items-center justify-center p-1 bg-white mx-auto">
                  <img src="assets/logo.png" alt="Official Seal" class="w-12 h-12 object-contain opacity-90">
                </div>
                <p class="text-[9px] font-bold text-[#496B50] uppercase mt-1">${I18n.t('receipt.nocSeal')}</p>
              </div>
              <div class="text-right">
                <p class="font-bold text-[#202C24]">${I18n.t('receipt.nocManagingDirector')}</p>
                <p class="text-[10px] text-[#496B50]">Dream Finance System</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  showReceipt(receiptNumber) {
    const receipt = store.state.receipts.find(r => r.receiptNumber === receiptNumber);
    if (!receipt) return alert("Receipt not found");
    
    const existing = document.getElementById('receiptModalBackdrop');
    if (existing) existing.remove();

    const div = document.createElement('div');
    div.innerHTML = this.renderReceiptModal(receipt);
    const modalEl = div.firstElementChild;
    document.body.appendChild(modalEl);
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        this.closeReceiptModal();
        document.removeEventListener('keydown', onEsc);
      }
    };
    document.addEventListener('keydown', onEsc);
  },

  closeReceiptModal() {
    const modal = document.getElementById('receiptModalBackdrop');
    if (modal) modal.remove();
  },

  printReceipt() {
    window.print();
  },

  renderClosureModalForLoan(loanId) {
    const loan = store.state.loans.find(l => l.id === loanId);
    if (!loan) return alert("Loan not found");
    
    const existing = document.getElementById('closureModalBackdrop');
    if (existing) existing.remove();

    const div = document.createElement('div');
    div.innerHTML = this.renderClosureCertificate(loan);
    const modalEl = div.firstElementChild;
    document.body.appendChild(modalEl);
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        modalEl.remove();
        document.removeEventListener('keydown', onEsc);
      }
    };
    document.addEventListener('keydown', onEsc);
  },

  openWhatsAppAck(receiptNumber) {
    const receipt = store.state.receipts.find(r => r.receiptNumber === receiptNumber);
    if (!receipt) return;

    const isTa = I18n.currentLang === 'ta';
    const message = isTa ? `*ட்ரீம் ஃபைனான்ஸ் நுண் கடன் நிறுவனம் - ராமேஸ்வரம் கிளை*
வணக்கம் ${receipt.clientName},
தங்களின் வாராந்திர தவணை வெற்றிகரமாக பெறப்பட்டது.

*ரசீது எண்:* ${receipt.receiptNumber}
*பெறப்பட்ட தொகை:* ₹${receipt.amount}
*அசல் பகுதி:* ₹${receipt.principalPart} | *வட்டி பகுதி:* ₹${receipt.interestPart}
*தேதி:* ${receipt.paymentDate}
*செலுத்திய முறை:* ${receipt.mode} (Ref: ${receipt.referenceId})
*வசூலித்த முகவர்:* ${receipt.agentName} (${receipt.agentId})

தவணைத் தொகையை குறித்த நேரத்தில் செலுத்தியதற்கு நன்றி!
_ட்ரீம் ஃபைனான்ஸ், ராமேஸ்வரம்_` : `*DREAM FINANCE MICRO-CREDIT CO. - RAMESWARAM*
Hello ${receipt.clientName},
Your weekly EMI payment has been successfully recorded.

*Receipt No:* ${receipt.receiptNumber}
*Amount Received:* ₹${receipt.amount}
*Principal:* ₹${receipt.principalPart} | *Interest:* ₹${receipt.interestPart}
*Date:* ${receipt.paymentDate}
*Mode:* ${receipt.mode} (Ref: ${receipt.referenceId})
*Collecting Agent:* ${receipt.agentName} (${receipt.agentId})

Thank you for your prompt payment!
_Dream Finance, Rameswaram Branch_`;

    const cleanPhone = (receipt.clientMobile || "9876543210").replace(/[^0-9]/g, '');
    const waUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  }
};
