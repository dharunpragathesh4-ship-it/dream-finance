// Dream Finance System - Main Application Controller

const App = {
  currentRole: 'client', // 'client' | 'agent' | 'admin'
  language: 'en', // 'en' | 'ta'

  init() {
    I18n.setLanguage(this.language);

    // Subscribe store to auto-refresh current active view
    store.subscribe(() => {
      this.renderCurrentView();
    });

    this.renderHeader();
    this.switchRole('client');
  },

  switchRole(role) {
    this.currentRole = role;
    this.updateRolePills();
    this.renderCurrentView();
  },

  renderCurrentView() {
    if (this.currentRole === 'client') {
      ClientPortal.render();
    } else if (this.currentRole === 'agent') {
      AgentPortal.render();
    } else if (this.currentRole === 'admin') {
      AdminPortal.render();
    }
  },

  updateRolePills() {
    const roles = ['client', 'agent', 'admin'];
    roles.forEach(r => {
      const btn = document.getElementById(`roleBtn_${r}`);
      if (btn) {
        if (r === this.currentRole) {
          btn.className = "px-3.5 py-1.5 rounded-full text-xs font-bold bg-cyan-900 text-white shadow-md transition-all flex items-center gap-1.5 ring-2 ring-cyan-700/50";
        } else {
          btn.className = "px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all flex items-center gap-1.5";
        }
      }
    });

    // Update labels in pills
    const roleClient = document.getElementById('roleLabel_client');
    if (roleClient) roleClient.textContent = I18n.t('nav.client');

    const roleAgent = document.getElementById('roleLabel_agent');
    if (roleAgent) roleAgent.textContent = I18n.t('nav.agent');

    const roleAdmin = document.getElementById('roleLabel_admin');
    if (roleAdmin) roleAdmin.textContent = I18n.t('nav.admin');
  },

  toggleLanguage() {
    this.language = this.language === 'en' ? 'ta' : 'en';
    I18n.setLanguage(this.language);
    this.renderHeader();
    this.updateRolePills();
    this.renderCurrentView();
  },

  confirmReset() {
    if (confirm(I18n.t('nav.resetConfirm'))) {
      store.resetState();
      alert(I18n.t('nav.resetSuccess'));
    }
  },

  renderHeader() {
    const subtitle = document.getElementById('brandSubtitle');
    if (subtitle) subtitle.textContent = I18n.t('nav.brandSubtitle');

    const langBtn = document.getElementById('langToggleBtn');
    if (langBtn) {
      langBtn.textContent = I18n.t('nav.langToggle');
      langBtn.title = this.language === 'en' ? 'Switch Language to தமிழ்' : 'Switch Language to English';
    }

    const footerText = document.getElementById('footerText');
    if (footerText) footerText.innerHTML = I18n.t('footer.copyright');
  }
};

// Initialize once DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
