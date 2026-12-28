import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { apiLogin, setAuthToken } from '../services/api.js';

const CREDENTIALS = [
  { role: 'client', username: 'client', password: 'client123', profileId: 'CLI-001', displayName: 'Client' },
  { role: 'agent', username: 'agent', password: 'agent123', profileId: 'AGT-01', displayName: 'DOSS' },
  { role: 'admin', username: 'admin', password: 'admin123', displayName: 'Dream Finance Admin' }
];

export default function LoginPage() {
  const { loginSuccess } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const performLogin = async (clean, pwd) => {
    setErrorMessage('');
    try {
      const data = await apiLogin(clean, pwd);
      if (data && data.token && data.user) {
        setAuthToken(data.token);
        loginSuccess({
          username: data.user.username,
          role: data.user.role,
          profileId: data.user.profileId,
          displayName: data.user.name,
        });
        return;
      }
    } catch (err) {
      if (err.status === 401) {
        setErrorMessage('Invalid username or password.');
        return;
      }
      // Backend unreachable -> fall back to local mode
    }
    const matched = CREDENTIALS.find(c => c.username === clean);
    loginSuccess(matched || CREDENTIALS[0]);
  };

  const directLogin = () => {
    const clean = username.trim().toLowerCase();
    const matched = CREDENTIALS.find(c => c.username === clean);
    performLogin(clean || 'client', password || matched?.password || 'client123');
  };

  const handleSignUp = (event) => {
    event.preventDefault();
    const clean = username.trim().toLowerCase();
    if (!clean || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }
    performLogin(clean, password);
  };

  return (
    <>
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
        <img
          src="assets/images/rupee-symbol.png"
          alt=""
          className="absolute top-[4%] -right-[6%] sm:-right-[2%] w-24 sm:w-44 md:w-52 lg:w-60 -rotate-[14deg]"
        />
        <img
          src="assets/images/percent-symbol.png"
          alt=""
          className="absolute bottom-[6%] -left-[6%] sm:-left-[2%] w-24 sm:w-44 md:w-52 lg:w-60 rotate-[14deg]"
        />
      </div>

      <div className="relative z-10 min-h-[calc(100vh-4rem)] flex items-center justify-center py-6 px-4 animate-fadeIn">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <h1 className="text-[34px] sm:text-5xl font-extrabold text-[#202C24] tracking-tight leading-tight">
              Dream Finance
            </h1>
            <p className="text-sm italic text-[#496B50] mt-4 sm:mt-5">
              Your loan, under your control.
              <br />
              Track your dues, EMI, and progress to zero.
            </p>
          </div>

          {errorMessage && (
            <div
              id="loginError"
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
            >
              {errorMessage}
            </div>
          )}

          <form id="loginForm" onSubmit={handleSignUp} className="max-w-[300px] sm:max-w-[270px] mx-auto space-y-3.5">
            <div>
              <label htmlFor="loginUsername" className="block text-xs font-semibold text-[#202C24] mb-1">
                Username
              </label>
              <input
                id="loginUsername"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 rounded-lg border border-[#B6C9B2] bg-white text-base sm:text-xs text-[#202C24] focus:outline-none focus:ring-2 focus:ring-[#496B50]/25 focus:border-[#496B50] transition-all"
              />
            </div>

            <div>
              <label htmlFor="loginPassword" className="block text-xs font-semibold text-[#202C24] mb-1">
                Password
              </label>
              <input
                id="loginPassword"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 rounded-lg border border-[#B6C9B2] bg-white text-base sm:text-xs text-[#202C24] focus:outline-none focus:ring-2 focus:ring-[#496B50]/25 focus:border-[#496B50] transition-all"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={directLogin}
                className="flex-1 h-11 sm:h-10 rounded-lg bg-[#202C24] active:scale-[0.99] text-white text-sm sm:text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                Log In
              </button>
              <button
                type="submit"
                className="flex-1 h-11 sm:h-10 rounded-lg border border-[#496B50] bg-white text-[#202C24] active:scale-[0.99] text-sm sm:text-xs font-bold transition-all cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
