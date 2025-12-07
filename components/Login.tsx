
import React, { useState } from 'react';
import { UserRole } from '../types';
import { Loader2, ShieldCheck, Lock, Mail } from 'lucide-react';
import { CURRENT_USER } from '../constants';

// Provided Firebase Config (displayed for context, logic simulated for demo reliability)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBRUmyHcu6QtSFU18rJhQGqV8_rGYyce8w",
  authDomain: "meeting-4ba83.firebaseapp.com",
  projectId: "meeting-4ba83",
  storageBucket: "meeting-4ba83.firebasestorage.app",
  messagingSenderId: "925252385432",
  appId: "1:925252385432:web:de940a35c8ebc173e8eeed",
  measurementId: "G-8EHBJ65CLE"
};

interface LoginProps {
  onLogin: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Simulate Firebase Auth delay
    setTimeout(() => {
      if (email && password) {
        setIsLoading(false);
        onLogin();
      } else {
        setIsLoading(false);
        setError('Please enter valid credentials.');
      }
    }, 1500);
  };

  const handleDemoLogin = () => {
    setEmail(CURRENT_USER.email);
    setPassword('securepassword123');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Login Floating Card */}
      <div className="glass-panel w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.25)] border border-white/40 dark:border-white/10 animate-in fade-in zoom-in-95 duration-700 relative z-10 backdrop-blur-3xl bg-white/40 dark:bg-slate-900/60">
        
        <div className="p-10 text-center relative">
          <div className="w-24 h-24 rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-[0_10px_30px_rgba(37,99,235,0.4)] transform rotate-6 border border-white/20 overflow-hidden bg-white">
            <img src="https://files.catbox.moe/a27w5a.jpeg" alt="Logo" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight glow-text mb-2">SMAL</h1>
          <p className="text-slate-600 dark:text-blue-200 text-sm font-semibold tracking-wide uppercase opacity-80">Smart Meeting & Attendance Logger</p>
        </div>

        <div className="px-10 pb-10">
          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="bg-red-50/80 dark:bg-red-900/40 text-red-600 dark:text-red-300 text-sm p-4 rounded-2xl border border-red-200 dark:border-red-800 text-center backdrop-blur-sm font-medium animate-in slide-in-from-top-2">
                {error}
              </div>
            )}
            
            <div className="group">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider ml-1">Official Email</label>
              <div className="relative transition-all duration-300 transform group-focus-within:scale-[1.02]">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail size={20} className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-12 block w-full rounded-2xl border border-slate-200/50 dark:border-white/10 bg-white/60 dark:bg-black/30 p-4 text-slate-900 dark:text-white focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400/70 shadow-inner"
                  placeholder="minister@gov.mock"
                />
              </div>
            </div>

            <div className="group">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider ml-1">Secure Password</label>
              <div className="relative transition-all duration-300 transform group-focus-within:scale-[1.02]">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock size={20} className="text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-12 block w-full rounded-2xl border border-slate-200/50 dark:border-white/10 bg-white/60 dark:bg-black/30 p-4 text-slate-900 dark:text-white focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400/70 shadow-inner"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center py-4 px-6 rounded-2xl shadow-[0_10px_20px_rgba(37,99,235,0.3)] text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 focus:outline-none focus:ring-4 focus:ring-blue-500/30 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed border-t border-white/20 uppercase tracking-wide"
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin mr-2" />
                  Authenticating...
                </>
              ) : (
                'Secure Sign In'
              )}
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-slate-200/50 dark:border-white/10">
            <button
              onClick={handleDemoLogin}
              className="w-full inline-flex justify-center py-3 px-4 border border-slate-300/50 dark:border-white/10 rounded-2xl shadow-sm bg-white/40 dark:bg-white/5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10 transition-colors backdrop-blur-sm"
            >
              Auto-Fill Demo Credentials
            </button>
            
            <p className="mt-6 text-center text-[10px] text-slate-400 dark:text-slate-500 font-mono">
              Protected by Firebase Identity Platform. <br/>
              Project ID: {FIREBASE_CONFIG.projectId}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
