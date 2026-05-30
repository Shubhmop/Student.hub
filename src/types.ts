/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserStats {
  level: number;
  xp: number;
  streak: number;
  studyMinutes: number;
  quizzesCompleted: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  stats: UserStats;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  description: string;
  uploaderName: string;
  uploaderEmail: string;
  date: string;
  fileSize: string;
  likes: number;
  base64Data?: string;
  mimeType?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  difficulty: "Easy" | "Medium" | "Hard";
  rewardXp: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  userId: string;
  userName: string;
  quizId: string;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  xpEarned: number;
  date: string;
}

export interface ChatMessage {
  sender: "user" | "bot";
  text: string;
  timestamp: string;
}

export interface ChatCompanion {
  id: string;
  name: string;
  role: string;
  theme: string;
  bgGradient: string;
  avatarUrl: string;
  greeting: string;
  description: string;
}

export interface StudySlot {
  id: string;
  time: string;
  subject: string;
  task: string;
  duration: number; // in mins
  completed: boolean;
}

export interface DaySchedule {
  day: string;
  slots: StudySlot[];
}

export interface Timetable {
  id: string;
  userId: string;
  title: string;
  schedule: DaySchedule[];
  created: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  avatar: string;
  level: number;
  xp: number;
  streak: number;
}
