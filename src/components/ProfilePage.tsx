/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { Sparkles, UserCheck, Flame, BookOpen, Clock, RefreshCcw } from "lucide-react";
import { User } from "../types";

interface ProfilePageProps {
  user: User | null;
  onUpdateSuccess: (updatedUser: User) => void;
  onOpenAuth: () => void;
}

export default function ProfilePage({ user, onUpdateSuccess, onOpenAuth }: ProfilePageProps) {
  const [name, setName] = useState(user?.name || "");
  const [avatarSeed, setAvatarSeed] = useState(user?.name || "Student_Seed_1337");
  const [submitting, setSubmitting] = useState(false);

  // Pre-seed funny avatar suggestions list
  const suggestedSeedList = useMemo(() => ["Asuka", "Mikasa", "Lelouch", "Yuki", "Haru", "Rei", "Deku", "Kira"], []);

  const handleProfileUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    const token = localStorage.getItem("anime-study-token");

    const calculatedAvatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(avatarSeed)}`;

    fetch("/api/user/profile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        name,
        avatar: calculatedAvatarUrl
      })
    })
      .then((res) => res.json())
      .then((data) => {
        setSubmitting(false);
        if (data.error) {
          alert(data.error);
          return;
        }
        // Success! Reload user payload client-side state
        const recompiledUser: User = {
          ...user,
          name: data.name,
          avatar: data.avatar
        };
        onUpdateSuccess(recompiledUser);
        alert("✨ Profile updated successfully! Your anime avatar compiles correctly!");
      })
      .catch((err) => {
        console.error("Profile update failed:", err);
        setSubmitting(false);
      });
  };

  const handleRandomizeAvatar = () => {
    const rSeed = suggestedSeedList[Math.floor(Math.random() * suggestedSeedList.length)] + "_" + Math.floor(Math.random() * 100);
    setAvatarSeed(rSeed);
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4 animate-fade-in" id="profile-unauth">
        <div className="bg-pink-500/10 border border-pink-500/20 p-8 rounded-3xl flex flex-col justify-center items-center">
          <Sparkles className="h-10 w-10 text-pink-500 mb-3 animate-pulse" />
          <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-105 font-mono uppercase tracking-wide">
            Workspace profile locked
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 pb-4 leading-relaxed font-sans max-w-xs">
            Authenticate session tokens to personalize your academic avatar and sync levels!
          </p>
          <button
            id="profile-decl-auth"
            onClick={onOpenAuth}
            className="px-6 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-indigo-500 rounded-xl cursor-pointer hover:from-pink-600 transition-all shadow-md focus:outline-none"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in" id="profile-page">
      
      {/* Profile Info & Core Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Statistics panel */}
        <div className="md:col-span-1 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-6 rounded-2xl shadow-xs text-center flex flex-col justify-between h-[380px]">
          <div className="space-y-4 flex flex-col items-center">
            
            {/* Avatar image preview */}
            <div className="relative group/avatar">
              <img
                src={user.avatar}
                alt="Profile Avatar"
                referrerPolicy="no-referrer"
                className="h-24 w-24 rounded-full border-4 border-pink-500/20 p-1 group-hover/avatar:border-pink-550 transition-colors bg-slate-50 dark:bg-slate-950"
              />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-pink-500 border border-white dark:border-slate-900 rounded-full flex items-center justify-center text-white text-[10px] font-mono font-bold shadow-xs">
                {user.stats?.level ?? 1}
              </div>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-105">
                {user.name}
              </h3>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5 whitespace-nowrap overflow-ellipsis">
                {user.email}
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="border-t border-slate-50 dark:border-slate-801 pt-4 space-y-3 font-mono text-center">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Streak Record</span>
              <span className="font-bold text-amber-500">🔥 {user.stats?.streak} Days</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 font-mono">Total Level XP</span>
              <span className="font-bold text-indigo-500">{user.stats?.xp} Points</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Completed Quizzes</span>
              <span className="font-bold text-rose-500">{user.stats?.quizzesCompleted ?? 0}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Minutes Studied</span>
              <span className="font-bold text-cyan-600 dark:text-cyan-400">{user.stats?.studyMinutes ?? 0} Min</span>
            </div>
          </div>
        </div>

        {/* Edit profile configuration form */}
        <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-800 p-6 rounded-2xl shadow-xs flex flex-col justify-between h-[380px]" id="edit-profile-form">
          <div>
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-50 dark:border-slate-804 mb-5">
              <UserCheck className="h-5 w-5 text-pink-500" />
              <h3 className="text-sm font-bold text-slate-850 dark:text-slate-100 font-sans uppercase tracking-wider font-mono">
                Persona Customizer Room
              </h3>
            </div>

            <form onSubmit={handleProfileUpdateSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-slate-400 font-mono uppercase tracking-wide mb-1.5">
                  Update Display Name
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  placeholder="Insert custom display moniker"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs rounded-xl dark:text-white"
                  required
                />
              </div>

              {/* Avatar Seed */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 font-mono uppercase tracking-wide">
                  Avatar Compile Seed
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    id="profile-avatar-seed-input"
                    type="text"
                    value={avatarSeed}
                    onChange={(e) => setAvatarSeed(e.target.value)}
                    className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs rounded-xl dark:text-white font-mono"
                    placeholder="Enter Custom Dicebear compile seed..."
                  />
                  <button
                    id="profile-randomize-avatar-btn"
                    type="button"
                    onClick={handleRandomizeAvatar}
                    className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-705 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer rounded-xl transition-all flex items-center gap-1 font-mono text-xs"
                    title="Random seed"
                  >
                    <RefreshCcw className="h-4 w-4" />
                    <span>RANDOM</span>
                  </button>
                </div>
              </div>

            </form>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800/60 pt-4 flex justify-end">
            <button
              id="profile-submit-update-btn"
              onClick={handleProfileUpdateSubmit}
              disabled={submitting}
              className="px-5 py-2.8 text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-indigo-500 cursor-pointer rounded-xl hover:from-pink-600 transition-all shadow-md focus:outline-none"
            >
              {submitting ? "Recompiling Persona..." : "Commit Profile Changes"}
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
