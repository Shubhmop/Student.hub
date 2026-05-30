/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useRef } from "react";
import { GraduationCap, Award, CheckCircle, XCircle, Trophy, Play, Star, AlertCircle, ArrowRight, Flame, Sparkles } from "lucide-react";
import { Quiz, User } from "../types";

interface QuizHubProps {
  user: User | null;
  onOpenAuth: () => void;
  updateStatsOnServer: (xp: number, mins: number, solvedQuiz: boolean) => void;
}

export default function QuizHub({ user, onOpenAuth, updateStatsOnServer }: QuizHubProps) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Quiz State
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isQuestionAnswered, setIsQuestionAnswered] = useState(false);
  const [answersCountCorrect, setAnswersCountCorrect] = useState(0);

  // Question Timer Limit Config
  const [timerLimit, setTimerLimit] = useState(30);
  const [questionTimer, setQuestionTimer] = useState(30);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Result Summary Slate
  const [showResults, setShowResults] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  // Fetch standard quizzes on mount
  useEffect(() => {
    let active = true;
    fetch("/api/quizzes")
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setQuizzes(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Quiz load failed:", err);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Question Timer Effect
  useEffect(() => {
    if (activeQuiz && !isQuestionAnswered && !showResults) {
      setQuestionTimer(timerLimit);
      timerRef.current = setInterval(() => {
        setQuestionTimer((prev) => {
          if (prev <= 1) {
            // Auto force answer on expire
            clearInterval(timerRef.current!);
            handleOptionSelect(""); // blank answer
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeQuiz, currentQuestionIdx, isQuestionAnswered, showResults, timerLimit]);

  // Handle choice submission
  const handleOptionSelect = (option: string) => {
    if (isQuestionAnswered) return; // single click
    if (timerRef.current) clearInterval(timerRef.current);

    setSelectedAnswer(option);
    setIsQuestionAnswered(true);

    const isCorrect = option === activeQuiz?.questions[currentQuestionIdx].correctAnswer;
    if (isCorrect) {
      setAnswersCountCorrect((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (!activeQuiz) return;
    
    if (currentQuestionIdx < activeQuiz.questions.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
      setSelectedAnswer(null);
      setIsQuestionAnswered(false);
    } else {
      // Finished Quiz! Calculate Reward XP (e.g. correct count percent of base reward)
      const successRate = answersCountCorrect / activeQuiz.questions.length;
      const rewardedTotal = Math.round(activeQuiz.rewardXp * successRate);
      setEarnedXp(rewardedTotal);

      // Submit results to server if user is available
      if (user) {
        const token = localStorage.getItem("anime-study-token");
        fetch("/api/quizzes/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            quizId: activeQuiz.id,
            score: answersCountCorrect,
            totalQuestions: activeQuiz.questions.length,
            xpEarned: rewardedTotal
          })
        })
          .then((res) => res.json())
          .then((data) => {
            if (data.success) {
              updateStatsOnServer(rewardedTotal, 0, true);
            }
          })
          .catch((err) => console.error("Score commit fail:", err));
      }

      setShowResults(true);
    }
  };

  const startQuizSession = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setCurrentQuestionIdx(0);
    setSelectedAnswer(null);
    setIsQuestionAnswered(false);
    setAnswersCountCorrect(0);
    setShowResults(false);
    setEarnedXp(0);
  };

  const exitQuizArena = () => {
    setActiveQuiz(null);
    setShowResults(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in" id="quiz-hub-container">
      
      {!activeQuiz ? (
        // LIST OF CHANNELS / QUIZZES
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch max-w-6xl">
            <div className="bg-gradient-to-r from-pink-500/10 to-indigo-500/10 p-6 rounded-2xl border border-pink-500/20 lg:col-span-2 flex flex-col justify-center">
              <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Trophy className="h-6 w-6 text-yellow-500 animate-bounce" />
                Live Quiz Arena
              </h3>
              <p className="text-xs text-slate-505 dark:text-slate-405 mt-1.5 leading-relaxed font-sans">
                Test your knowledge under timing pressure and secure your spot on the study leaderboard! Completing questions with high accuracy builds high character XP immediately. Adjust the time limit per question below to tailor the assessment speed.
              </p>
            </div>

            {/* Configurable Timer Section */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 flex flex-col justify-center min-w-[280px]" id="timer-config-card">
              <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-500 dark:text-indigo-400 font-extrabold block mb-2">
                ⏱️ TIMER LIMIT CONFIG
              </span>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-350 font-sans">
                  Question Time Limit:
                </label>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setTimerLimit((prev) => Math.max(5, prev - 5))}
                    className="px-2 py-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-md text-slate-600 dark:text-slate-400 hover:text-white hover:bg-pink-500 cursor-pointer text-xs font-bold transition-all"
                  >
                    -5s
                  </button>
                  <span className="text-sm font-black text-pink-500 font-mono w-10 text-center">
                    {timerLimit}s
                  </span>
                  <button
                    onClick={() => setTimerLimit((prev) => Math.min(180, prev + 5))}
                    className="px-2 py-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 rounded-md text-slate-600 dark:text-slate-400 hover:text-white hover:bg-pink-500 cursor-pointer text-xs font-bold transition-all"
                  >
                    +5s
                  </button>
                </div>
              </div>
              
              <input
                type="range"
                min="5"
                max="120"
                step="5"
                value={timerLimit}
                onChange={(e) => setTimerLimit(parseInt(e.target.value, 10))}
                className="w-full accent-pink-500 cursor-pointer h-1.5 bg-slate-105 dark:bg-slate-950 rounded-lg appearance-none"
              />
              <div className="flex justify-between text-[9px] text-slate-400 mt-1.5 font-mono">
                <span>5s (Hardcore)</span>
                <span>120s (Relaxed)</span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-400 font-sans text-xs animate-pulse font-medium">
              Loading study quizzes...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="quizzes-grid">
              {quizzes.map((quiz) => {
                const badgeDiffColors = {
                  Easy: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
                  Medium: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
                  Hard: "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                };

                return (
                  <div
                    key={quiz.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 p-6 rounded-2xl shadow-xs hover:shadow-md transition-all flex flex-col justify-between h-52 hover:-translate-y-0.5 cursor-pointer"
                    id={`quiz-card-${quiz.id}`}
                    onClick={() => {
                      if (!user) {
                        onOpenAuth();
                      } else {
                        startQuizSession(quiz);
                      }
                    }}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] px-2.5 py-1 bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 font-mono font-black uppercase rounded-md">
                          {quiz.subject}
                        </span>
                        <span className={`text-[10px] px-2.5 py-1 font-mono font-bold uppercase rounded-md ${badgeDiffColors[quiz.difficulty]}`}>
                          {quiz.difficulty}
                        </span>
                      </div>

                      <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 line-clamp-2 truncate text-wrap leading-tight max-w-[220px]">
                        {quiz.title}
                      </h4>

                      <p className="text-xs text-slate-400 font-mono mt-2">
                        📋 {quiz.questions.length} Questions
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-800/60 pt-3.5 mt-4">
                      <span className="text-[11px] font-bold text-pink-500 font-mono uppercase tracking-wide">
                        🏆 Rewards: +{quiz.rewardXp} XP
                      </span>

                      <button
                        id={`enter-quiz-btn-${quiz.id}`}
                        className="flex items-center space-x-1 px-3 py-1.5 bg-gradient-to-r from-pink-500 to-indigo-500 text-white rounded-lg cursor-pointer transform hover:scale-[1.03] text-xs font-bold leading-none font-mono tracking-tight"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>ENTER</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        // ACTIVE QUIZ INTERACTIVE RUN GAMEPLAY
        <div className="max-w-2xl mx-auto space-y-6" id="active-quiz-frame">
          
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <span className="text-[10px] px-2.5 py-1 bg-pink-500/10 text-pink-500 font-mono font-black uppercase rounded-md">
                {activeQuiz.subject}
              </span>
              <p className="text-xs text-slate-400 font-mono mt-1">
                Active Assessment: {activeQuiz.title}
              </p>
            </div>
            <button
              id="exit-quiz-btn"
              onClick={exitQuizArena}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
            >
              Exit Arena
            </button>
          </div>

          {!showResults ? (
            // ACTIVE QUESTION SCREEN
            <div className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 p-6 rounded-3xl shadow-lg relative">
              
              {/* Question Tickers & Timer bar */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-mono font-medium text-slate-500">
                  <span>Question {currentQuestionIdx + 1} of {activeQuiz.questions.length}</span>
                  <span className={`font-black ${questionTimer < 10 ? "text-rose-500 animate-pulse font-extrabold" : "text-indigo-505"}`}>
                    ⚡ {questionTimer}s Remaining
                  </span>
                </div>
                {/* Visual Timer Progress Bar */}
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-pink-500 to-indigo-500 transition-all duration-1000"
                    style={{ width: `${(questionTimer / timerLimit) * 100}%` }}
                  />
                </div>
              </div>

              {/* Big Question Display */}
              <div className="my-6">
                <h4 className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-white leading-relaxed">
                  {activeQuiz.questions[currentQuestionIdx].question}
                </h4>
              </div>

              {/* Multiple Choice Option Buttons */}
              <div className="space-y-3" id="quiz-options-set">
                {activeQuiz.questions[currentQuestionIdx].options.map((option) => {
                  const isCorrectAnswer = option === activeQuiz.questions[currentQuestionIdx].correctAnswer;
                  const isSelected = option === selectedAnswer;

                  let buttonStyle = "border-slate-200 hover:border-pink-500/30 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/10";
                  if (isQuestionAnswered) {
                    if (isCorrectAnswer) {
                      buttonStyle = "bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-semibold shadow-xs shadow-emerald-500/5";
                    } else if (isSelected) {
                      buttonStyle = "bg-rose-500/10 border-rose-500/40 text-rose-600 dark:text-rose-400 font-semibold shadow-xs";
                    } else {
                      buttonStyle = "opacity-45 border-slate-100 dark:border-slate-8 border-dotted pointer-events-none";
                    }
                  }

                  return (
                    <button
                      key={option}
                      id={`option-btn-${option.replace(/\s+/g, "-")}`}
                      disabled={isQuestionAnswered}
                      onClick={() => handleOptionSelect(option)}
                      className={`w-full text-left p-4.5 rounded-2xl border text-xs sm:text-sm transition-all focus:outline-none flex items-center justify-between cursor-pointer leading-relaxed ${buttonStyle}`}
                    >
                      <span>{option}</span>
                      {isQuestionAnswered && isCorrectAnswer && (
                        <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0" />
                      )}
                      {isQuestionAnswered && isSelected && !isCorrectAnswer && (
                        <XCircle className="h-4.5 w-4.5 text-rose-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Explanation section if answered */}
              {isQuestionAnswered && (
                <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 rounded-2xl md:p-5 flex items-start space-x-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed animate-fade-in line-clamp-3">
                  <AlertCircle className="h-4.5 w-4.5 text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-indigo-500 font-mono block uppercase tracking-wide mb-1">
                      Yuki Explains
                    </span>
                    {activeQuiz.questions[currentQuestionIdx].explanation || "Selecting matching formula theorems constructs core balances. Keep focusing!"}
                  </div>
                </div>
              )}

              {/* Next Question Control bar */}
              {isQuestionAnswered && (
                <button
                  id="quiz-next-question-btn"
                  onClick={handleNextQuestion}
                  className="w-full flex items-center justify-center space-x-1.5 p-4 bg-gradient-to-r from-pink-500 to-rose-505 hover:from-pink-600 cursor-pointer text-white text-xs sm:text-sm font-bold rounded-2xl shadow-md transition-all active:scale-95"
                >
                  <span>
                    {currentQuestionIdx < activeQuiz.questions.length - 1 ? "Next Formula Question" : "Complete Assessment & Claim XP"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

            </div>
          ) : (
            // QUIZ ASSESSMENT RESULTS
            <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 p-8 rounded-3xl shadow-xl space-y-6 text-center animate-bounce-in flex flex-col items-center">
              
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-full animate-pulse shadow-md">
                <Trophy className="h-10 w-10 text-amber-500" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-800 dark:text-white font-sans tracking-tight">
                  Assessment Completed!
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  You cracked through: {activeQuiz.title}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full max-w-sm my-2">
                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl">
                  <span className="text-2xl font-black text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1 font-mono leading-none">
                    {answersCountCorrect} / {activeQuiz.questions.length}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono font-bold tracking-widest block uppercase mt-1">
                    Score
                  </span>
                </div>
                <div className="bg-pink-550/5 dark:bg-pink-950/20 border border-pink-500/20 p-4 rounded-2xl flex flex-col justify-center items-center">
                  <span className="text-2xl font-black text-pink-500 flex items-center justify-center gap-0.5 font-mono leading-none">
                    +{earnedXp} XP
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono font-bold tracking-widest block uppercase mt-1">
                    Award Gained
                  </span>
                </div>
              </div>

              {/* Congratulatory Feedback */}
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                {answersCountCorrect === activeQuiz.questions.length
                  ? "Flawless score study senpai! Shinichi Kudo himself is deeply impressed with your empirical reasoning!"
                  : "Excellent effort! Review the notes summary sheets and clear out doubts again to secure 100% next round!"}
              </p>

              <button
                id="return-arena-btn"
                onClick={exitQuizArena}
                className="w-full max-w-sm p-3 bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs sm:text-sm font-bold rounded-2xl cursor-pointer hover:bg-slate-800 transition-colors shadow-sm"
              >
                Return to Arena
              </button>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
