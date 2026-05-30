/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BookOpen, GraduationCap, Compass, Calendar, Bot, Sun, Moon, LogIn, User, LogOut, Flame, Sparkles } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useMemo } from "react";
import { User as UserType } from "../types";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: UserType | null;
  onLogout: () => void;
  onOpenAuth: () => void;
}

export default function Navbar({ activeTab, setActiveTab, user, onLogout, onOpenAuth }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();

  const navigationItems = useMemo(() => [
    { id: "home", label: "Dashboard", icon: Compass },
    { id: "notes", label: "Study Room (Notes)", icon: BookOpen },
    { id: "quiz", label: "Quiz Arena", icon: GraduationCap },
    { id: "chatbot", label: "AI Companion", icon: Bot },
    { id: "timetable", label: "AI Scheduler", icon: Calendar },
  ], []);

  // Level XP Progress
  const xpProgress = useMemo(() => {
    if (!user) return 0;
    const currentXp = user.stats?.xp ?? 0;
    const baseThisLevel = ((user.stats?.level ?? 1) - 1) * 500;
    const currentLevelProgress = currentXp - baseThisLevel;
    const percent = (currentLevelProgress / 500) * 100;
    return Math.min(Math.max(percent, 5), 100); // at least 5% bar visibility
  }, [user]);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/75 dark:bg-slate-950/75 backdrop-blur-md border-b border-pink-500/20 dark:border-pink-500/10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Logo / Title */}
        <div 
          onClick={() => setActiveTab("home")}
          className="flex items-center space-x-2 cursor-pointer group"
          id="nav-logo"
        >
          <div className="relative p-2 bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-500 rounded-xl text-white shadow-[0_0_15px_rgba(236,72,153,0.4)] transform transition-transform group-hover:scale-105">
            <GraduationCap className="h-6 w-6" />
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-yellow-400 rounded-full animate-ping" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter bg-gradient-to-r from-pink-400 to-cyan-400 bg-clip-text text-transparent font-sans">
              STUDY<span className="text-slate-900 dark:text-cyan-400 font-mono font-medium text-lg">.HUB</span>
            </h1>
            <span className="text-[10px] text-pink-400 tracking-widest font-mono uppercase block -mt-1 font-bold">
              SENPAI LAB v1.0
            </span>
          </div>
        </div>

        {/* Tabs for desktop */}
        <nav className="hidden md:flex space-x-1 lg:space-x-2" id="nav-tabs">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`tab-btn-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-purple-600/20 to-transparent border-l-4 border-pink-500 text-pink-400 shadow-[0_0_15px_rgba(236,72,153,0.15)]"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/30"
                }`}
              >
                <Icon className={`h-4.5 w-4.5 transition-transform ${isActive ? "scale-110 text-pink-400" : ""}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Stats & Actions */}
        <div className="flex items-center space-x-3" id="nav-actions">
          
          {/* Theme Toggle */}
          <button
            id="theme-toggle-btn"
            onClick={toggleTheme}
            className="p-2 cursor-pointer bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            title="Toggle Theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
          </button>

          {user ? (
            <div className="flex items-center space-x-2.5">
              
              {/* Streak Widget */}
              <div className="flex items-center space-x-1 px-2.5 py-1.5 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-500/10 rounded-xl text-xs font-semibold shadow-xs">
                <Flame className="h-4 w-4 fill-amber-500" />
                <span className="font-mono">{user.stats?.streak ?? 1}d Streak</span>
              </div>

              {/* User XP Gauge (Desktop Only) */}
              <div className="hidden lg:flex flex-col w-28 text-[11px]">
                <div className="flex justify-between items-center text-slate-500 dark:text-slate-400 font-mono font-medium mb-0.5">
                  <span>Lv.{user.stats?.level ?? 1}</span>
                  <span>{user.stats?.xp ?? 0} XP</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden border border-slate-200 dark:border-slate-800">
                  <div 
                    className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${xpProgress}%` }}
                  />
                </div>
              </div>

              {/* Profile Avatar / Mini Dropdown */}
              <div className="flex items-center space-x-2 pl-1 border-l border-slate-100 dark:border-slate-800">
                <button
                  id="profile-nav-trigger"
                  onClick={() => setActiveTab("profile")}
                  className="flex items-center space-x-2 group cursor-pointer focus:outline-none"
                >
                  <div className="relative">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="h-8.5 w-8.5 rounded-full border-2 border-pink-500/30 p-0.5 group-hover:border-pink-500 transition-colors"
                    />
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full" />
                  </div>
                  <div className="hidden md:block text-left">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 group-hover:text-pink-500 transition-colors truncate max-w-[90px]">
                      {user.name}
                    </p>
                    <p className="text-[10px] text-indigo-500 font-mono mt-[-1px]">
                      STUDENT
                    </p>
                  </div>
                </button>

                <button
                  id="nav-logout-btn"
                  onClick={onLogout}
                  className="p-1.5 text-slate-400 hover:text-red-500 dark:text-slate-500 hover:dark:text-red-400 transition-colors cursor-pointer rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900"
                  title="Sign Out"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>

            </div>
          ) : (
            <button
              id="login-btn-navbar"
              onClick={onOpenAuth}
              className="flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-pink-500 to-indigo-600 cursor-pointer rounded-xl hover:from-pink-600 hover:to-indigo-700 shadow-md shadow-pink-500/10 transform transition-transform active:scale-95"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In / Sign Up</span>
            </button>
          )}

        </div>
      </div>

      {/* Tabs for mobile */}
      <div className="md:hidden flex overflow-x-auto px-2 py-2 border-t border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-950 scrollbar-none space-x-1">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors shrink-0 ${
                isActive
                  ? "bg-pink-100/50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              <Icon className="h-3.5 w-3.5 mr-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
