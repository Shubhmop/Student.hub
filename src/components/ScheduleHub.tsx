/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Calendar, Sparkles, Check, CheckSquare, Clock, Plus, Zap, Trash2, ArrowRight } from "lucide-react";
import { Timetable, User } from "../types";

interface ScheduleHubProps {
  user: User | null;
  onOpenAuth: () => void;
  updateStatsOnServer: (xp: number, mins: number, solvedQuiz: boolean) => void;
}

export default function ScheduleHub({ user, onOpenAuth, updateStatsOnServer }: ScheduleHubProps) {
  // Config state for generating AI layout
  const [studyHours, setStudyHours] = useState(4);
  const [focusGoal, setFocusGoal] = useState("Underclassman Final exam consolidation");
  const [selectedDays, setSelectedDays] = useState<string[]>(["Monday", "Wednesday", "Friday"]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(["Chemistry", "Physics"]);

  const [activeTimetable, setActiveTimetable] = useState<Timetable | null>(null);
  const [generatingAI, setGeneratingAI] = useState(false);

  // Available days & subjects
  const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const studySubjects = ["Chemistry", "Physics", "Computer Science", "Biology", "World History"];

  const toggleDaySelection = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleSubjectSelection = (sub: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
    );
  };

  // Submit preferences to AI backend Endpoint
  const handleGenerateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (selectedSubjects.length === 0) {
      alert("Please check at least one subject to structure your timetable!");
      return;
    }
    if (selectedDays.length === 0) {
      alert("Please check at least one week day!");
      return;
    }

    setGeneratingAI(true);

    fetch("/api/timetable/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `AI Study Plan: ${focusGoal.substring(0, 30)}...`,
        studyHours,
        subjects: selectedSubjects,
        focusGoal,
        days: selectedDays
      })
    })
      .then((res) => res.json())
      .then((newTimetable) => {
        setGeneratingAI(false);
        setActiveTimetable(newTimetable);
        updateStatsOnServer(40, 0, false); // generate reward!
        alert("✨ AI Timetable generated successfully! You earned +40 XP Senpai Planner Award!");
      })
      .catch((err) => {
        console.error("AI timetable failed:", err);
        setGeneratingAI(false);
      });
  };

  // Toggle study slot completion on client side
  const handleToggleSlotCompleted = (dayName: string, slotId: string) => {
    if (!activeTimetable) return;

    let totalTasksAwardXp = false;
    let completedSlotReward = false;

    const updatedSchedule = activeTimetable.schedule.map((dayObj) => {
      if (dayObj.day === dayName) {
        const updatedSlots = dayObj.slots.map((s) => {
          if (s.id === slotId) {
            const nextCompletedState = !s.completed;
            if (nextCompletedState) {
              completedSlotReward = true;
            }
            return { ...s, completed: nextCompletedState };
          }
          return s;
        });

        // Check if all slots in this day is completed
        const allCompletedNow = updatedSlots.every((s) => s.completed);
        const originallyAllCompleted = dayObj.slots.every((s) => s.completed);
        if (allCompletedNow && !originallyAllCompleted) {
          totalTasksAwardXp = true; // award bonus!
        }

        return { ...dayObj, slots: updatedSlots };
      }
      return dayObj;
    });

    setActiveTimetable({
      ...activeTimetable,
      schedule: updatedSchedule
    });

    if (completedSlotReward) {
      updateStatsOnServer(15, 30, false); // +15 XP for checkmark and +30 minutes studied
    }
    if (totalTasksAwardXp) {
      alert("🔥 AMAZING FOCUS! You completed all scheduled activities for today! Gained heavy +50 XP!");
      updateStatsOnServer(50, 0, false);
    }
  };

  const removeTimetable = () => {
    setActiveTimetable(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in" id="timetable-hub">
      
      {!activeTimetable ? (
        // FORM SETUP AREA
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-gradient-to-r from-pink-500/15 via-rose-500/5 to-indigo-505/10 p-6 rounded-2xl border border-pink-500/10">
              <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.8">
                <Sparkles className="h-5 w-5 text-pink-500 animate-pulse" />
                Smart AI Timetable Generator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed max-w-xl font-sans">
                Tell Yuki-senpai your available hours, school subjects, and active exam goals. We will synthesize an optimized lofi-balancing timetable to keep you fully energized without burning out.
              </p>
            </div>

            <form onSubmit={handleGenerateSchedule} className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-805 p-6 rounded-2xl space-y-6 shadow-xs">
              
              {/* Daily hours study bar */}
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wide mb-1.5">
                  Daily Study Hours Allocation ({studyHours} Hours)
                </label>
                <input
                  id="hours-slider-input"
                  type="range"
                  min="2"
                  max="12"
                  value={studyHours}
                  onChange={(e) => setStudyHours(Number(e.target.value))}
                  className="w-full accent-pink-500 h-2 bg-slate-100 dark:bg-slate-950 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono mt-1 pr-1">
                  <span>2 Hours (Breezy study)</span>
                  <span>12 Hours (Senku Beast mode)</span>
                </div>
              </div>

              {/* Goal Input */}
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wide mb-1.5">
                  Primary Study Goal / Aspiration
                </label>
                <input
                  id="focus-goal-input"
                  type="text"
                  placeholder="e.g. Ace college calculus midterms or solve biology diagrams"
                  value={focusGoal}
                  onChange={(e) => setFocusGoal(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2.5 text-xs rounded-xl dark:text-white"
                  required
                />
              </div>

              {/* Week Days list selectors */}
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wide mb-2">
                  Target Days to Schedule
                </label>
                <div className="flex flex-wrap gap-2">
                  {weekDays.map((day) => {
                    const isSelected = selectedDays.includes(day);
                    return (
                      <button
                        key={day}
                        id={`day-select-btn-${day}`}
                        type="button"
                        onClick={() => toggleDaySelection(day)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                          isSelected
                            ? "bg-slate-900 border border-slate-900 text-white dark:bg-white dark:text-slate-950 font-bold"
                            : "bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subjects Checklist Selector */}
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wide mb-2">
                  Select Focus Subject Arenas
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {studySubjects.map((sub) => {
                    const isChecked = selectedSubjects.includes(sub);
                    return (
                      <div
                        key={sub}
                        id={`subject-box-${sub.replace(/\s+/g, "-")}`}
                        onClick={() => toggleSubjectSelection(sub)}
                        className={`p-3 border rounded-xl cursor-pointer transition-all flex items-center space-x-2 ${
                          isChecked
                            ? "bg-pink-500/10 border-pink-500/30 text-pink-600 dark:text-pink-400 font-bold"
                            : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                          isChecked ? "bg-pink-500 border-pink-500 text-white" : "border-slate-300 dark:border-slate-700"
                        }`}>
                          {isChecked && <Check className="h-3 w-3 inline" />}
                        </div>
                        <span className="text-xs truncate">{sub}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-105 dark:border-slate-800/60 flex justify-end">
                <button
                  id="submit-generate-plan-btn"
                  type="submit"
                  disabled={generatingAI}
                  className="flex items-center space-x-1.5 px-6 py-2.8 text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-indigo-500 cursor-pointer rounded-xl hover:from-pink-600 hover:to-indigo-600 shadow-md shadow-pink-500/15"
                >
                  <Zap className="h-4 w-4 fill-current animate-bounce" />
                  <span>{generatingAI ? "Mapping out study routines..." : "Synthesize AI Schedule Plan (+40 XP)"}</span>
                </button>
              </div>

            </form>
          </div>

          {/* SIDEBAR TIPS */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-805 p-6 rounded-2xl shadow-xs">
              <h4 className="text-xs font-black text-slate-550 dark:text-slate-300 font-mono uppercase tracking-widest flex items-center gap-1.5 mb-3">
                <Calendar className="h-4.5 w-4.5 text-pink-500" />
                Yuki's Planner Rules
              </h4>
              <ul className="space-y-3.5 text-xs text-slate-500 dark:text-slate-400 font-sans leading-relaxed">
                <li className="flex items-start space-x-2">
                  <span className="text-pink-500 font-mono font-bold shrink-0">1.</span>
                  <span>Completing tasks scheduled on your smart calendar updates your study dashboard XP dynamically!</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-pink-500 font-mono font-bold shrink-0">2.</span>
                  <span>Marking active tasks completed awards <strong className="text-slate-800 dark:text-white font-mono">+15 XP and +30 minutes</strong> study metrics tracking on profiles.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-pink-500 font-mono font-bold shrink-0">3.</span>
                  <span>Finishing all tasks matching a specific day awards special <strong className="text-pink-500 font-mono font-bold">+50 XP bonus multipliers!</strong></span>
                </li>
              </ul>
            </div>
          </div>

        </div>
      ) : (
        // DYNAMIC WEEK VIEW COMPLETED GRID
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800/60">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 font-sans tracking-tight">
                {activeTimetable.title}
              </h3>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5 uppercase tracking-tight">
                COMPILATION DATE: {activeTimetable.created}
              </p>
            </div>
            <button
              id="delete-timetable-btn"
              onClick={removeTimetable}
              className="flex items-center space-x-1.5 px-3.5 py-1.8 bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-505/20 text-xs font-bold rounded-lg cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.8 w-3.8" />
              <span>Reset Workspace</span>
            </button>
          </div>

          {/* Schedule Week Columns Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="timetable-week-columns-grid">
            {activeTimetable.schedule.map((dayObj) => {
              const allDone = dayObj.slots.every((s) => s.completed);
              return (
                <div
                  key={dayObj.day}
                  className={`bg-white dark:bg-slate-900 border p-5 rounded-2xl shadow-xs transition-colors flex flex-col justify-between ${
                    allDone ? "border-emerald-500/30 bg-emerald-500/5" : "border-slate-200/60 dark:border-slate-800/60"
                  }`}
                  id={`timetable-column-${dayObj.day}`}
                >
                  <div>
                    <div className="flex justify-between items-center pb-3 mb-4 border-b border-slate-50 dark:border-slate-800/65">
                      <h4 className="text-sm font-extrabold text-slate-805 dark:text-slate-100">
                        {dayObj.day}
                      </h4>
                      {allDone ? (
                        <span className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 font-mono font-bold rounded-full">
                          🎯 ALL COMPLETED
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-950 text-slate-400 font-mono font-bold rounded-full">
                          PENDING ({dayObj.slots.filter((s) => !s.completed).length})
                        </span>
                      )}
                    </div>

                    {/* Draggable/Togglable Study Blocks */}
                    <div className="space-y-3.5">
                      {dayObj.slots.map((slot) => (
                        <div
                          key={slot.id}
                          id={`slot-box-${slot.id}`}
                          onClick={() => handleToggleSlotCompleted(dayObj.day, slot.id)}
                          className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start space-x-2.5 ${
                            slot.completed
                              ? "bg-slate-50 dark:bg-slate-950/40 border-slate-200 opacity-60 line-through text-slate-400"
                              : "bg-slate-50/50 hover:bg-slate-50 dark:bg-slate-900/50 dark:hover:bg-slate-900/10 border-slate-100 dark:border-slate-800"
                          }`}
                        >
                          <div className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                            slot.completed ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-955"
                          }`}>
                            {slot.completed && <Check className="h-3 w-3 inline" />}
                          </div>

                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] px-2 py-0.2 bg-indigo-505/10 text-pink-500 rounded-sm font-bold font-mono uppercase mr-1 inline-block">
                              {slot.subject}
                            </span>
                            <span className="text-xs text-slate-400 font-mono block mt-1">
                              🕒 {slot.time} ({slot.duration}m)
                            </span>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1.5 leading-tight text-wrap">
                              {slot.task}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-50 dark:border-slate-808 pt-3 mt-4 text-center">
                    <p className="text-[10px] text-slate-400 font-mono uppercase tracking-tight">
                      ALL COMPLETED ADDS EXTRA +50 XP MULTIPLIER
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
