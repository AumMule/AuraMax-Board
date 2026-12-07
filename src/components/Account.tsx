import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { LogIn, LogOut, User as UserIcon, X, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userRepository } from '../services/repositories';

const Account = () => {
  const { user, isAuthenticated, isLoading, error, login, register, logout, clearError } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const localUsername = userRepository.getUsername();

  const openModal = (initialMode: 'login' | 'register') => {
    clearError();
    setMode(initialMode);
    setShowModal(true);
  };

  const closeModal = () => {
    clearError();
    setShowModal(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({ username: username.trim(), email: email.trim(), password });
      }
      setPassword('');
      setShowModal(false);
    } catch {
      // error is exposed via AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading && !showModal) {
    return (
      <div className="flex items-center gap-2.5 w-full text-zinc-400">
        <Loader2 size={15} className="animate-spin text-orange-400" />
        <span className="text-[12px] font-medium">Checking session...</span>
      </div>
    );
  }

  return (
    <>
      {isAuthenticated && user ? (
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-orange-500 to-purple-600 flex items-center justify-center text-white font-black text-[11px] flex-shrink-0">
              {user.username.substring(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-white truncate">{user.username}</p>
              <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-white/[0.06] transition-colors flex-shrink-0"
          >
            <LogOut size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => openModal('login')}
          className="flex items-center justify-between gap-2 w-full text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-zinc-400 flex-shrink-0">
              <UserIcon size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-zinc-200 truncate">{localUsername}</p>
              <p className="text-[10px] text-orange-400/90 font-medium truncate">Sign in to sync</p>
            </div>
          </div>
          <LogIn size={14} className="text-zinc-500 flex-shrink-0" />
        </button>
      )}

      {showModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={closeModal}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#121214] border border-white/[0.08] shadow-2xl p-6 text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-base font-bold tracking-tight">
                    {mode === 'login' ? 'Sign in to NEXUS' : 'Create NEXUS account'}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {mode === 'login'
                      ? 'Access your cloud workspace'
                      : 'Sync tasks, goals, and focus history'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06] mb-4">
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    setMode('login');
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    mode === 'login'
                      ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    setMode('register');
                  }}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    mode === 'register'
                      ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Register
                </button>
              </div>

              {error && (
                <div className="mb-4 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && (
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Your name"
                      className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500/50"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500/50"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500/50"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 disabled:opacity-50 text-sm font-semibold text-white shadow-lg shadow-orange-900/30 transition-all flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Account;
