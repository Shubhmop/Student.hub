/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect, useRef } from "react";
import { Send, Bot, Sparkles, Trash2, ArrowRight, User, GraduationCap, Compass, BookOpen } from "lucide-react";
import { ChatMessage, ChatCompanion } from "../types";

export default function AIChatRoom() {
  // Avatars & Tutors configuration
  const companions: ChatCompanion[] = useMemo(() => [
    {
      id: "yuki",
      name: "Yuki Senpai",
      role: "Chemistry & Sciences Senior",
      theme: "cyan",
      bgGradient: "from-cyan-500/10 via-teal-500/10 to-indigo-500/10 border-cyan-500/20",
      avatarUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Yuki",
      greeting: "Welcome to the lab! Yuki-senpai here. I was organizing some organic formula balances. What academic concepts or problem sheets can I explain for you today? Keep focused, okay?",
      description: "Knowledgable, slightly strict college senior who loves structural analysis and tidy outlines."
    },
    {
      id: "haru",
      name: "Haru Underclassman",
      role: "Bubbly Motivation Advisor",
      theme: "amber",
      bgGradient: "from-amber-500/10 via-orange-500/10 to-pink-500/10 border-orange-500/20",
      avatarUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Haru",
      greeting: "OH! HI!!! Haru is SO super excited to study together today! 🎉✨ Breaking down tough math puzzles or science folders is literally my favorite thing Ever! Let me cheer you on! What are we conquering first?! ✨🌈",
      description: "Optimistic, high-energy classmate who motivates study streaks with pure positivity."
    },
    {
      id: "rei",
      name: "Rei Researcher",
      role: "Quiet Algorithm Specialist",
      theme: "purple",
      bgGradient: "from-purple-500/10 via-indigo-500/10 to-pink-500/10 border-purple-500/20",
      avatarUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=Rei",
      greeting: "Rei here. Currently compilation logs are clear. If you require algorithmic dissection, mathematical proof sheets, or database code structures, specify variables. I suggest we isolate the core formulas systematically.",
      description: "Highly intellectual, quiet researcher who breaks down computer science and math into formula codeblocks."
    }
  ], []);

  const [activeCompanion, setActiveCompanion] = useState<ChatCompanion>(companions[0]);
  
  // Separate Chat History dictionary for each companion to keep their identity secure!
  const [sessionHistories, setSessionHistories] = useState<Record<string, ChatMessage[]>>({
    yuki: [{ sender: "bot", text: companions[0].greeting, timestamp: "Just now" }],
    haru: [{ sender: "bot", text: companions[1].greeting, timestamp: "Just now" }],
    rei: [{ sender: "bot", text: companions[2].greeting, timestamp: "Just now" }]
  });

  const [inputMessage, setInputMessage] = useState("");
  const [botIsThinking, setBotIsThinking] = useState(false);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll to bottom
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sessionHistories, activeCompanion]);

  const activeHistory = useMemo(() => {
    return sessionHistories[activeCompanion.id] || [];
  }, [sessionHistories, activeCompanion]);

  const handleSendMessage = () => {
    if (!inputMessage.trim() || botIsThinking) return;

    const userText = inputMessage;
    setInputMessage("");

    const newMsg: ChatMessage = {
      sender: "user",
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Update state synchronously for user message
    setSessionHistories((prev) => ({
      ...prev,
      [activeCompanion.id]: [...(prev[activeCompanion.id] || []), newMsg]
    }));

    setBotIsThinking(true);

    // Call server AI chat endpoint
    fetch("/api/chatbot/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: userText,
        companionId: activeCompanion.id,
        chatHistory: activeHistory
      })
    })
      .then((res) => res.json())
      .then((data) => {
        setBotIsThinking(false);
        const botMsg: ChatMessage = {
          sender: "bot",
          text: data.text || "Yuki-senpai experienced a minor packet lag. Try asking again!",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setSessionHistories((prev) => ({
          ...prev,
          [activeCompanion.id]: [...(prev[activeCompanion.id] || []), botMsg]
        }));
      })
      .catch((err) => {
        console.error("Chatbot API failed:", err);
        setBotIsThinking(false);
        const botMsg: ChatMessage = {
          sender: "bot",
          text: "I experienced communication packet loss. Make sure the backend server details are fully active!",
          timestamp: "Error"
        };
        setSessionHistories((prev) => ({
          ...prev,
          [activeCompanion.id]: [...(prev[activeCompanion.id] || []), botMsg]
        }));
      });
  };

  const clearChatHistory = () => {
    setSessionHistories((prev) => ({
      ...prev,
      [activeCompanion.id]: [{
        sender: "bot",
        text: activeCompanion.greeting,
        timestamp: "Just now"
      }]
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in" id="chatbot-page">
      
      {/* Visual layout: Companion Sidebar + Primary Chat Frame */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 h-[74vh]">
        
        {/* SIDEBAR: Companion Cards lists */}
        <div className="md:col-span-1 space-y-4 flex flex-col justify-between" id="companion-sidebar">
          <div className="space-y-3">
            <h3 className="text-xs font-black text-slate-400 font-mono uppercase tracking-widest pl-1 mb-2">
              Select Study Companion
            </h3>

            <div className="space-y-2.5">
              {companions.map((comp) => {
                const isActive = activeCompanion.id === comp.id;
                
                let borderTheme = "border-slate-100 hover:border-slate-300 dark:border-slate-800";
                if (isActive) {
                  if (comp.theme === "cyan") borderTheme = "border-cyan-500 shadow-sm shadow-cyan-500/10";
                  if (comp.theme === "amber") borderTheme = "border-amber-500 shadow-sm shadow-amber-500/10";
                  if (comp.theme === "purple") borderTheme = "border-purple-500 shadow-sm shadow-purple-500/10";
                }

                return (
                  <div
                    key={comp.id}
                    id={`companion-card-${comp.id}`}
                    onClick={() => {
                      if (!botIsThinking) {
                        setActiveCompanion(comp);
                      }
                    }}
                    className={`p-3.5 bg-white dark:bg-slate-900 border rounded-2xl cursor-pointer transition-all flex items-center space-x-3 ${borderTheme} ${
                      isActive ? "scale-[1.02]" : "hover:-translate-y-0.2"
                    }`}
                  >
                    <img
                      src={comp.avatarUrl}
                      alt={comp.name}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full border border-slate-205 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0"
                    />
                    <div className="truncate">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {comp.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-mono tracking-tight uppercase block mt-0.5">
                        {comp.role}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hidden md:block bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/50 dark:border-slate-805 text-[11px] text-slate-400 font-sans leading-relaxed">
            <p className="font-bold text-slate-500 uppercase flex items-center gap-1 mb-1 text-[10px]">
              <Sparkles className="h-3.5 w-3.5 text-pink-500" />
              About Study Companions
            </p>
            Choose a companion depending on your current study needs. They have tailored personas designed to help explain academic concepts step-by-step.
          </div>
        </div>

        {/* CHAT FRAME */}
        <div className="md:col-span-3 flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 rounded-3xl overflow-hidden shadow-sm" id="chat-frame-panel">
          
          {/* Active Companion Hub Header */}
          <div className={`p-4.5 border-b border-light bg-gradient-to-r ${activeCompanion.bgGradient} flex items-center justify-between`}>
            <div className="flex items-center space-x-3">
              <img
                src={activeCompanion.avatarUrl}
                alt={activeCompanion.name}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-full border border-slate-200 dark:border-slate-800 shadow-xs"
              />
              <div>
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 font-sans tracking-tight">
                    {activeCompanion.name}
                  </h3>
                  <div className="flex items-center space-x-1 px-2 py-0.5 bg-pink-500/10 text-pink-500 rounded-full text-[9px] font-bold font-mono">
                    <span>STUDY TUTOR</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  Active Specialist | {activeCompanion.role}
                </p>
              </div>
            </div>

            <button
              id="clear-chat-log-btn"
              onClick={clearChatHistory}
              className="p-2 bg-slate-104 dark:bg-slate-800/50 text-slate-400 hover:text-rose-500 rounded-xl cursor-pointer transition-colors"
              title="Clear academic log history"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages Flow Area */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 max-h-[46vh] bg-slate-50/50 dark:bg-slate-950/20" id="chat-scroller-viewport">
            {activeHistory.map((message, index) => {
              const isUser = message.sender === "user";
              return (
                <div
                  key={index}
                  className={`flex items-start space-x-2.5 max-w-2xl ${
                    isUser ? "ml-auto flex-row-reverse space-x-reverse" : "mr-auto"
                  }`}
                >
                  {/* Sender Avatar badge */}
                  <div className="shrink-0">
                    {isUser ? (
                      <div className="h-8.5 w-8.5 rounded-full bg-gradient-to-tr from-pink-500 to-rose-500 flex items-center justify-center text-white border-2 border-slate-900 shadow-md">
                        <User className="h-4.5 w-4.5" />
                      </div>
                    ) : (
                      <img
                        src={activeCompanion.avatarUrl}
                        alt="Bot"
                        referrerPolicy="no-referrer"
                        className="h-8.5 w-8.5 rounded-full border border-slate-200 bg-slate-100 dark:bg-slate-800"
                      />
                    )}
                  </div>

                  {/* Bubble body content */}
                  <div
                    className={`p-3.5 rounded-2xl text-xs sm:text-sm shadow-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-sans"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-150 dark:border-slate-800"
                    }`}
                  >
                    {message.text}
                    <span
                      className={`block text-[9px] font-mono mt-2 text-right ${
                        isUser ? "text-slate-400 dark:text-slate-500" : "text-slate-400"
                      }`}
                    >
                      {message.timestamp}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Thinking Bubble */}
            {botIsThinking && (
              <div className="flex items-start space-x-2.5">
                <img
                  src={activeCompanion.avatarUrl}
                  alt="Thinking bot"
                  referrerPolicy="no-referrer"
                  className="h-8.5 w-8.5 rounded-full border bg-slate-100 dark:bg-slate-800"
                />
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 shadow-xs flex items-center space-x-1.5 animate-pulse">
                  <div className="w-1.5 h-1.5 bg-indigo-505 dark:bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-1.5 h-1.5 bg-indigo-505 dark:bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-1.5 h-1.5 bg-indigo-505 dark:bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            )}

            <div ref={threadEndRef} />
          </div>

          {/* Chat text Input Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800/60 flex items-center space-x-3.5">
            <input
              id="chat-user-message-input"
              type="text"
              placeholder={`Consult ${activeCompanion.name}... (Ask about formulas, science theories, or codes)`}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSendMessage();
              }}
              disabled={botIsThinking}
              className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-4 py-2.5 text-xs sm:text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500/25 dark:text-white"
            />
            <button
              id="send-chat-msg-btn"
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || botIsThinking}
              className="p-2.5 cursor-pointer bg-gradient-to-r from-pink-500 to-indigo-500 hover:from-pink-600 hover:to-indigo-600 text-white rounded-xl transition-all shadow-md shadow-pink-500/15 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
