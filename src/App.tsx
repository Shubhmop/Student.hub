/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { ThemeProvider } from "./components/ThemeProvider";
import Navbar from "./components/Navbar";
import HomeDashboard from "./components/HomeDashboard";
import NotesHub from "./components/NotesHub";
import QuizHub from "./components/QuizHub";
import AIChatRoom from "./components/AIChatRoom";
import ScheduleHub from "./components/ScheduleHub";
import ProfilePage from "./components/ProfilePage";
import AuthPage from "./components/AuthPage";
import { User, UserStats } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [user, setUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [checkingAuthOnMount, setCheckingAuthOnMount] = useState(true);

  // Authenticate user on mount if token is saved
  useEffect(() => {
    const token = localStorage.getItem("anime-study-token");
    if (!token) {
      setCheckingAuthOnMount(false);
      return;
    }

    fetch("/api/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Token expired");
        }
        return res.json();
      })
      .then((data) => {
        setUser(data);
        setCheckingAuthOnMount(false);
      })
      .catch((err) => {
        console.warn("Autoauth failed, clearing stale creds:", err);
        localStorage.removeItem("anime-study-token");
        setCheckingAuthOnMount(false);
      });
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("anime-study-token");
    setUser(null);
    setActiveTab("home");
    alert("👋 Goshujinsama / Senpai! Successfully logged out. See you next study hour!");
  }, []);

  const handleAuthSuccess = useCallback((loggedInUser: User) => {
    setUser(loggedInUser);
    setIsAuthOpen(false);
    setActiveTab("home");
  }, []);

  // Sync / Add user XP rewards synchronously to server
  const handleUpdateStats = useCallback((xpGained: number, minutesGained: number, completedQuiz: boolean) => {
    if (!user) return; // not logged in

    const token = localStorage.getItem("anime-study-token");
    fetch("/api/user/xp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        xpGained,
        studyMinutesGained: minutesGained,
        completedQuiz
      })
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.stats) {
          // Update client side user stats dynamically!
          setUser((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              stats: data.stats
            };
          });
          if (data.levelUp) {
            alert(`🌟 LEVEL UP! 🎉 You reached Academic Level ${data.stats.level}! Magnificent effort! Keep studying!`);
          }
        }
      })
      .catch((err) => {
        console.error("XP writeback state sync failed:", err);
      });
  }, [user]);

  // Handle Dynamic Tab Switching
  const renderActiveTabContent = useMemo(() => {
    switch (activeTab) {
      case "home":
        return (
          <HomeDashboard
            user={user}
            setActiveTab={setActiveTab}
            onOpenAuth={() => setIsAuthOpen(true)}
            updateStatsOnServer={handleUpdateStats}
          />
        );
      case "notes":
        return (
          <NotesHub
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            updateStatsOnServer={handleUpdateStats}
          />
        );
      case "quiz":
        return (
          <QuizHub
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            updateStatsOnServer={handleUpdateStats}
          />
        );
      case "chatbot":
        return <AIChatRoom />;
      case "timetable":
        return (
          <ScheduleHub
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            updateStatsOnServer={handleUpdateStats}
          />
        );
      case "profile":
        return (
          <ProfilePage
            user={user}
            onUpdateSuccess={(updated) => setUser(updated)}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        );
      default:
        return (
          <HomeDashboard
            user={user}
            setActiveTab={setActiveTab}
            onOpenAuth={() => setIsAuthOpen(true)}
            updateStatsOnServer={handleUpdateStats}
          />
        );
    }
  }, [activeTab, user, handleUpdateStats]);

  if (checkingAuthOnMount) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950 text-white font-sans text-xs">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="animate-pulse tracking-wider text-[11px] font-medium text-slate-300">
            Gathering study deck assets...
          </p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-300 font-sans">
        
        {/* Header/Navbar bar */}
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          user={user}
          onLogout={handleLogout}
          onOpenAuth={() => setIsAuthOpen(true)}
        />

        {/* Primary Page Canvas Frame */}
        <main className="pb-16 min-h-[80vh]">
          {renderActiveTabContent}
        </main>

        {/* Bottom copyright visual credits */}
        <footer className="py-6 border-t border-slate-200/50 dark:border-slate-900 bg-white/40 dark:bg-slate-950/40 text-center text-[10px] text-slate-400 font-mono">
          <div className="max-w-7xl mx-auto px-4">
            <p>STUDY.HUB &copy; 2026 | YOUR DIGITAL LOFI ANIME STUDY COMPANION SCREEN</p>
            <p className="mt-1 opacity-60">MADE BY STUDENTS, FOR STUDENTS. ALL RIGHTS RESERVED.</p>
          </div>
        </footer>

        {/* Global Modal dialog auth entry */}
        {isAuthOpen && (
          <AuthPage
            onClose={() => setIsAuthOpen(false)}
            onSuccess={handleAuthSuccess}
          />
        )}

      </div>
    </ThemeProvider>
  );
}
