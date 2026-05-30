/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { X, LogIn, UserPlus, Eye, EyeOff, Sparkles } from "lucide-react";
import { User } from "../types";

interface AuthPageProps {
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export default function AuthPage({ onClose, onSuccess }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errorText, setErrorText] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText("");
    setLoading(true);

    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
    const bodyObj = isLogin ? { email, password } : { name, email, password };

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyObj)
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        if (data.error) {
          setErrorText(data.error);
          return;
        }
        // Save token & user
        localStorage.setItem("anime-study-token", data.token);
        onSuccess(data.user);
        onClose();
      })
      .catch((err) => {
        console.error("Auth submit failed:", err);
        setLoading(false);
        setErrorText("Communication latency, please authenticate again.");
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in" id="auth-modal">
      <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl border border-slate-205 dark:border-slate-800 shadow-2xl relative overflow-hidden flex flex-col justify-between p-6">
        
        {/* Decorative Top Accent line */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-pink-500 to-indigo-600" />

        {/* Header Close button */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <Sparkles className="text-pink-500 h-4.5 w-4.5" />
            <span className="text-xs font-black text-slate-400 font-mono uppercase tracking-widest pl-0.5">
              Hub Verification
            </span>
          </div>
          <button
            id="close-auth-modal"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-500 p-1.5 cursor-pointer bg-slate-100 dark:bg-slate-800 rounded-full transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Visual Novel Anime Welcome Dialog bubble */}
        <div className="bg-pink-500/10 border border-pink-500/20 p-4 rounded-2xl mb-6 flex items-start space-x-3 text-xs leading-normal">
          <img
            src="https://api.dicebear.com/7.x/adventurer/svg?seed=Yuki"
            alt="Yuki registration desk"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full border border-pink-500/20 bg-white"
          />
          <div>
            <span className="font-bold text-pink-500 font-mono block mb-0.5 text-[10.5px]">
              YUKI-SENPAI AT THE GATE
            </span>
            <p className="text-slate-600 dark:text-slate-300">
              {isLogin
                ? "Welcome back to the campus study room! Specify your passcode sheets to synchronise your streak data."
                : "A new researcher! Glad to have you! Set custom login configurations so we can compile your homework charts."}
            </p>
          </div>
        </div>

        {/* Main interactive Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {!isLogin && (
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wide mb-1">
                Your Full Name
              </label>
              <input
                id="auth-name-input"
                type="text"
                placeholder="e.g. Eren Yeager"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs rounded-xl dark:text-white"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wide mb-1">
              Email Address
            </label>
            <input
              id="auth-email-input"
              type="email"
              placeholder="e.g. student@campushub.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs rounded-xl dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wide mb-1">
              Secret Passcode
            </label>
            <div className="relative">
              <input
                id="auth-password-input"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs rounded-xl pr-10 dark:text-white font-mono"
                required
              />
              <button
                id="toggle-auth-password"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-500 cursor-pointer text-xs font-mono"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Feedback error line */}
          {errorText && (
            <p className="text-[11px] font-mono text-rose-500 text-center font-bold">
              🚫 {errorText}
            </p>
          )}

          {/* Submit Action buttons */}
          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-1.5 p-3.5 bg-gradient-to-r from-pink-500 to-indigo-600 hover:from-pink-600 hover:to-indigo-700 text-white cursor-pointer rounded-xl font-bold font-sans text-xs sm:text-sm shadow-md shadow-pink-500/15 transition-all"
          >
            {isLogin ? (
              <>
                <LogIn className="h-4 w-4" />
                <span>{loading ? "Verifying Credentials..." : "Authenticate Session"}</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                <span>{loading ? "Compiling User..." : "Register Hub Account"}</span>
              </>
            )}
          </button>
        </form>

        {/* Modal Bottom Switch */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/60 text-center text-xs">
          <button
            id="switch-auth-mode-btn"
            onClick={() => {
              setIsLogin(!isLogin);
              setErrorText("");
            }}
            className="text-indigo-500 hover:text-indigo-600 cursor-pointer font-bold font-sans inline-flex items-center gap-1 focus:outline-none"
          >
            {isLogin ? "Join the campus! Register a New Account" : "Registered? Return to Login"}
          </button>
        </div>

      </div>
    </div>
  );
}
