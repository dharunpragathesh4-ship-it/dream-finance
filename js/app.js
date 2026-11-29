// Dream Finance System - Main Application Controller

const App = {
  AUTH_STORAGE_KEY: 'DREAM_FINANCE_AUTH_V1',
  isAuthenticated: false,
  currentUser: null,
  currentRole: 'client', // 'client' | 'agent' | 'admin'
  language: 'en', // 'en' | 'ta'

  init() {
    I18n.setLanguage(this.language);

    // Restore session if already logged in
    try {
      const savedAuth = sessionStorage.getItem(this.AUTH_STORAGE_KEY);
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (parsed && parsed.role) {
          this.isAuthenticated = true;
          this.currentUser = parsed;
          this.currentRole = parsed.role;
        }
      }
    } catch (e) {
      console.warn('Could not restore auth session:', e);
    }

    // Subscribe store to auto-refresh current active view when authenticated
    store.subscribe(() => {
      if (this.isAuthenticated) {
        this.renderCurrentView();
      }
    });

    this.initHeaderScroll();
    this.updateChromeVisibility();
    if (this.isAuthenticated) {
      this.renderHeader();
      this.switchRole(this.currentRole);
    } else {
      LoginPage.render();
    }
  },

  initHeaderScroll() {
    const updateWidth = () => {
      const header = document.getElementById('appHeader');
      if (!header || !this.isAuthenticated) return;
      const minWidth = 646;
      const maxWidth = 753;
      const progress = Math.min(1, Math.max(0, window.scrollY / 200));
      const targetWidth = Math.round(minWidth + (maxWidth - minWidth) * progress);
      header.style.maxWidth = `${targetWidth}px`;
    };
    window.addEventListener('scroll', updateWidth, { passive: true });
    this._updateHeaderWidth = updateWidth;
  },

  loginSuccess(user) {
    this.isAuthenticated = true;
    this.currentUser = {
      username: user.username,
      role: user.role,
      displayName: user.displayName
    };
    this.currentRole = user.role;
    try {
      sessionStorage.setItem(this.AUTH_STORAGE_KEY, JSON.stringify(this.currentUser));
    } catch (e) {
      console.warn('Could not persist auth session:', e);
    }
    this.updateChromeVisibility();
    this.renderHeader();
    this.switchRole(user.role);
    window.scrollTo(0, 0);
  },

  logout() {
    this.isAuthenticated = false;
    this.currentUser = null;
    try {
      sessionStorage.removeItem(this.AUTH_STORAGE_KEY);
    } catch (e) {
      console.warn('Could not clear auth session:', e);
    }
    this.updateChromeVisibility();
    LoginPage.errorMessage = '';
    LoginPage.showPassword = false;
    LoginPage.render();
    window.scrollTo(0, 0);
  },

  updateChromeVisibility() {
    const header = document.getElementById('appHeader');
    const footer = document.getElementById('appFooter');
    const clientNav = document.getElementById('clientHeaderNav');
    if (header) header.classList.toggle('hidden', !this.isAuthenticated);
    if (footer) footer.classList.toggle('hidden', !this.isAuthenticated);
    if (clientNav) {
      const showClientNav = this.isAuthenticated && this.currentRole === 'client';
      clientNav.classList.toggle('hidden', !showClientNav);
      clientNav.classList.toggle('flex', showClientNav);
    }
    if (this._updateHeaderWidth) this._updateHeaderWidth();
  },

  switchRole(role) {
    this.currentRole = role;
    this.updateChromeVisibility();
    this.updateRolePills();
    this.renderCurrentView();
  },

  renderCurrentView() {
    if (!this.isAuthenticated) {
      LoginPage.render();
      return;
    }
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
          btn.className = "px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#202C24] text-white shadow-md transition-all flex items-center gap-1.5 ring-2 ring-[#496B50]/40";
        } else {
          btn.className = "px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#E8EFE5] text-[#202C24] hover:bg-[#B6C9B2]/50 transition-all flex items-center gap-1.5";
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
