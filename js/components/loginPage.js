// Dream Finance System - Common Login Page Component

const LoginPage = {
  CREDENTIALS: [
    { role: 'client', username: 'client', password: 'client123', displayName: 'Demo Client' },
    { role: 'agent', username: 'agent', password: 'agent123', displayName: 'Field Collection Agent' },
    { role: 'admin', username: 'admin', password: 'admin123', displayName: 'Branch Administrator' }
  ],

  errorMessage: '',

  render() {
    const container = document.getElementById('portalContent');
    if (!container) return;

    const errorHtml = this.errorMessage
      ? `<div id="loginError" role="alert" class="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
           ${this.errorMessage}
         </div>`
      : '';

    container.innerHTML = `
      <div class="fixed inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
        <img
          src="assets/images/rupee-symbol.png"
          alt=""
          class="absolute top-[4%] -right-[4%] sm:-right-[2%] w-28 sm:w-44 md:w-52 lg:w-60 -rotate-[14deg]"
        >
        <img
          src="assets/images/percent-symbol.png"
          alt=""
          class="absolute bottom-[6%] -left-[4%] sm:-left-[2%] w-28 sm:w-44 md:w-52 lg:w-60 rotate-[14deg]"
        >
      </div>

      <div class="relative z-10 min-h-[calc(100vh-4rem)] flex items-center justify-center py-6 px-4 animate-fadeIn">
        <div class="w-full max-w-sm">

          <div class="text-center mb-6">
            <h1 class="text-4xl sm:text-5xl font-extrabold text-[#202C24] tracking-tight leading-tight">Dream Finance</h1>
            <p class="text-sm italic text-[#496B50] mt-5">
              Your loan, under your control.<br>
              Track your dues,  EMI, and progress to zero.
            </p>
          </div>

          ${errorHtml}

          <form id="loginForm" onsubmit="LoginPage.handleSignUp(event)" class="max-w-[260px] mx-auto space-y-3">
            <div>
              <label for="loginUsername" class="block text-xs font-semibold text-[#202C24] mb-1">Username</label>
              <input
                id="loginUsername"
                name="username"
                type="text"
                autocomplete="username"
                required
                class="w-full h-9 px-3 rounded-lg border border-[#B6C9B2] bg-white text-xs text-[#202C24] focus:outline-none focus:ring-2 focus:ring-[#496B50]/25 focus:border-[#496B50] transition-all"
              >
            </div>

            <div>
              <label for="loginPassword" class="block text-xs font-semibold text-[#202C24] mb-1">Password</label>
              <input
                id="loginPassword"
                name="password"
                type="password"
                autocomplete="current-password"
                required
                class="w-full h-9 px-3 rounded-lg border border-[#B6C9B2] bg-white text-xs text-[#202C24] focus:outline-none focus:ring-2 focus:ring-[#496B50]/25 focus:border-[#496B50] transition-all"
              >
            </div>

            <div class="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onclick="LoginPage.directLogin()"
                class="flex-1 h-9 rounded-lg bg-[#202C24] hover:bg-[#496B50] active:scale-[0.99] text-white text-xs font-bold shadow-sm transition-all cursor-pointer">
                Log In
              </button>
              <button
                type="submit"
                class="flex-1 h-9 rounded-lg border border-[#496B50] bg-white text-[#202C24] hover:bg-[#E8EFE5] active:scale-[0.99] text-xs font-bold transition-all cursor-pointer">
                Sign Up
              </button>
            </div>
          </form>

        </div>
      </div>
    `;
  },

  directLogin() {
    const username = (document.getElementById('loginUsername')?.value || '').trim().toLowerCase();
    const matched = this.CREDENTIALS.find(c => c.username === username);
    this.errorMessage = '';
    App.loginSuccess(matched || this.CREDENTIALS[0]);
  },

  handleSignUp(event) {
    event.preventDefault();
    const username = (document.getElementById('loginUsername')?.value || '').trim().toLowerCase();
    const password = document.getElementById('loginPassword')?.value || '';

    if (!username || !password) {
      this.errorMessage = 'Please enter both username and password.';
      this.render();
      return;
    }

    const matched = this.CREDENTIALS.find(c => c.username === username);
    this.errorMessage = '';
    App.loginSuccess(matched || { role: 'client', username, displayName: username });
  }
};
