/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Play, Pause, RotateCcw, Volume2, Trophy, Award, Flame, BookOpen, Clock, Music, ArrowRight, UserCheck, Sparkles, Upload, Search, Plus, Trash2, LogOut, Disc } from "lucide-react";
import { User, LeaderboardEntry } from "../types";

interface HomeDashboardProps {
  user: User | null;
  setActiveTab: (tab: string) => void;
  onOpenAuth: () => void;
  updateStatsOnServer: (xp: number, mins: number, solvedQuiz: boolean) => void;
}

export default function HomeDashboard({ user, setActiveTab, onOpenAuth, updateStatsOnServer }: HomeDashboardProps) {
  // Lofi Music Player States with real audio stream links
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [audioTracks, setAudioTracks] = useState([
    { title: "Cozy Study Desk Beats", author: "Lofi Chills", duration: "3:42", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", isSpotify: false },
    { title: "Tokyo Sunset Melodies", author: "Senpai Study Radio", duration: "4:15", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", isSpotify: false },
    { title: "Midnight Science Tea Cafe", author: "Rei Synth", duration: "2:58", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", isSpotify: false },
    { title: "Survey Corp Anthem Lofi", author: "Armin Beats", duration: "5:10", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", isSpotify: false }
  ]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Spotify integration state
  const [spotifyToken, setSpotifyToken] = useState<string | null>(() => localStorage.getItem("spotify_access_token"));
  const [spotifySearchQuery, setSpotifySearchQuery] = useState("");
  const [spotifySearchResults, setSpotifySearchResults] = useState<any[]>([]);
  const [isSearchingSpotify, setIsSearchingSpotify] = useState(false);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<any[]>([]);
  const [activePlayerTab, setActivePlayerTab] = useState<"playlist" | "upload" | "spotify">("playlist");
  const [spotifyErrorMessage, setSpotifyErrorMessage] = useState<string | null>(null);

  // Audio playback detailed controls
  const [volume, setVolume] = useState(0.8);
  const [trackProgress, setTrackProgress] = useState(0);
  const [trackDuration, setTrackDuration] = useState(0);

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds) || !isFinite(timeInSeconds)) return "0:00";
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  // Synchronize audio element whenever the active track changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    
    const track = audioTracks[currentTrackIndex];
    if (track && track.url) {
      const newAudio = new Audio(track.url);
      newAudio.loop = true;
      newAudio.volume = volume;

      const handleTimeUpdate = () => {
        setTrackProgress(newAudio.currentTime);
      };

      const handleDurationChange = () => {
        setTrackDuration(newAudio.duration || 0);
      };

      newAudio.addEventListener("timeupdate", handleTimeUpdate);
      newAudio.addEventListener("durationchange", handleDurationChange);
      newAudio.addEventListener("loadedmetadata", handleDurationChange);

      audioRef.current = newAudio;
      if (isPlayingMusic) {
        newAudio.play().catch(e => console.log("Audio play error:", e));
      }
    } else {
      audioRef.current = null;
      setTrackProgress(0);
      setTrackDuration(0);
    }
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [currentTrackIndex, audioTracks]);

  // Update volume whenever it changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Synchronize play/pause state
  useEffect(() => {
    if (audioRef.current) {
      if (isPlayingMusic) {
        audioRef.current.play().catch(e => console.log("Audio play error:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlayingMusic]);

  // Handle OAuth postMessage success listeners from redirect callback popups
  useEffect(() => {
    const handleSpotifyMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith(".run.app") && !origin.includes("localhost")) {
        return;
      }
      if (event.data?.type === "SPOTIFY_AUTH_SUCCESS") {
        const token = event.data.tokenData?.access_token;
        if (token) {
          setSpotifyToken(token);
          localStorage.setItem("spotify_access_token", token);
          setSpotifyErrorMessage(null);
          alert("🍀 Successfully connected to Spotify! You can now search or import preview tracks.");
          fetchSpotifyPlaylists(token);
        }
      } else if (event.data?.type === "SPOTIFY_AUTH_ERROR") {
        console.error("Spotify Connection Error:", event.data.error);
        setSpotifyErrorMessage(event.data.error || "Connection parameters unauthorized");
      }
    };
    window.addEventListener("message", handleSpotifyMessage);
    return () => window.removeEventListener("message", handleSpotifyMessage);
  }, []);

  const fetchSpotifyPlaylists = async (token: string) => {
    try {
      const res = await fetch("https://api.spotify.com/v1/me/playlists?limit=10", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSpotifyPlaylists(data.items || []);
      } else if (res.status === 401) {
        handleSpotifyDisconnect();
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (spotifyToken) {
      fetchSpotifyPlaylists(spotifyToken);
    }
  }, [spotifyToken]);

  const searchSpotifyTracks = async () => {
    if (!spotifySearchQuery.trim() || !spotifyToken) return;
    setIsSearchingSpotify(true);
    setSpotifyErrorMessage(null);
    try {
      const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(spotifySearchQuery)}&type=track&limit=10`, {
        headers: { Authorization: `Bearer ${spotifyToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSpotifySearchResults(data.tracks?.items || []);
      } else if (res.status === 401) {
        handleSpotifyDisconnect();
      } else {
        const err = await res.json();
        setSpotifyErrorMessage(err.error?.message || "Failed searching tracks");
      }
    } catch (e: any) {
      setSpotifyErrorMessage(e.message || "Network error searching tracks");
    } finally {
      setIsSearchingSpotify(false);
    }
  };

  const handleSpotifyDisconnect = () => {
    setSpotifyToken(null);
    localStorage.removeItem("spotify_access_token");
    setSpotifyPlaylists([]);
    setSpotifySearchResults([]);
  };

  const handleConnectSpotify = async () => {
    try {
      const response = await fetch("/api/auth/spotify/url");
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Make sure SPOTIFY_CLIENT_ID secrets are configured in AI Studio!");
      }
      const { url } = await response.json();
      const popup = window.open(url, "spotify_auth_popup", "width=600,height=700");
      if (!popup) {
        alert("⚠️ Please allow popups for Spotify connection to complete safely.");
      }
    } catch (err: any) {
      alert(`Could not sign in: ${err.message}\n\nPlease define SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET variables in your application settings first.`);
    }
  };

  const handleImportSpotifyTrack = (spotifyTrack: any) => {
    const playUrl = spotifyTrack.preview_url || "";
    const newTrack = {
      title: spotifyTrack.name,
      author: spotifyTrack.artists?.[0]?.name || "Spotify Match",
      duration: formatMs(spotifyTrack.duration_ms),
      url: playUrl,
      isSpotify: true,
      spotifyUri: spotifyTrack.uri
    };

    setAudioTracks(prev => [...prev, newTrack]);
    setCurrentTrackIndex(audioTracks.length);
    setIsPlayingMusic(true);
    if (!playUrl) {
      alert(`🎵 Imported "${spotifyTrack.name}"! Note: Full track streams require a premium Spotify app player; we've synced the layout metadata!`);
    } else {
      alert(`🎵 Imported and playing active sound preview of "${spotifyTrack.name}"!`);
    }
  };

  const formatMs = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    const objectUrl = URL.createObjectURL(file);
    const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;

    const newTrack = {
      title: nameWithoutExt,
      author: "Local Studio Upload",
      duration: "Local File",
      url: objectUrl,
      isSpotify: false
    };

    setAudioTracks(prev => [...prev, newTrack]);
    setCurrentTrackIndex(audioTracks.length);
    setIsPlayingMusic(true);
    alert(`🎵 Loaded "${nameWithoutExt}" into local browser playlist and started focus playback!`);
  };

  const handleRemoveTrack = (idxToRemove: number) => {
    if (audioTracks.length <= 1) return;
    
    // Revoke object URL to prevent memory leaks if local upload
    const track = audioTracks[idxToRemove];
    if (track && track.url && track.url.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(track.url);
      } catch (e) {}
    }

    setAudioTracks(prev => prev.filter((_, i) => i !== idxToRemove));
    if (currentTrackIndex === idxToRemove) {
      setCurrentTrackIndex(0);
    } else if (currentTrackIndex > idxToRemove) {
      setCurrentTrackIndex(prev => prev - 1);
    }
  };

  // Pomodoro Timer States
  const [focusLength, setFocusLength] = useState(25);
  const [breakLength, setBreakLength] = useState(5);
  const [pomoMinutes, setPomoMinutes] = useState(25);
  const [pomoSeconds, setPomoSeconds] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const timerInterval = useRef<NodeJS.Timeout | null>(null);

  const handleFocusLengthChange = (val: number) => {
    if (timerActive) return;
    setFocusLength(val);
    if (!isBreak) {
      setPomoMinutes(val);
      setPomoSeconds(0);
    }
  };

  const handleBreakLengthChange = (val: number) => {
    if (timerActive) return;
    setBreakLength(val);
    if (isBreak) {
      setPomoMinutes(val);
      setPomoSeconds(0);
    }
  };

  // Leaderboard State
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true);

  // Fetch Leaderboard on mount
  useEffect(() => {
    let active = true;
    fetch("/api/leaderboard")
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setLeaderboard(data);
          setIsLoadingLeaderboard(false);
        }
      })
      .catch((err) => {
        console.error("Leaderboard fetch error:", err);
        if (active) setIsLoadingLeaderboard(false);
      });
    return () => {
      active = false;
    };
  }, [user]); // Refresh on user login/status updates

  // Pomodoro Core logic
  useEffect(() => {
    if (timerActive) {
      timerInterval.current = setInterval(() => {
        if (pomoSeconds === 0) {
          if (pomoMinutes === 0) {
            // Timer Finished! Let's handle it
            clearInterval(timerInterval.current!);
            setTimerActive(false);

            if (!isBreak) {
              const earnedXp = focusLength * 2;
              alert(`🎯 Great job studying! Yuki-senpai awards you +${earnedXp} XP and +${focusLength} Study Minutes! Let's take a ${breakLength}-minute breather!`);
              updateStatsOnServer(earnedXp, focusLength, false);
              setIsBreak(true);
              setPomoMinutes(breakLength);
            } else {
              alert("🌸 Breather over! Ready to focus? Let's go!");
              setIsBreak(false);
              setPomoMinutes(focusLength);
            }
            setPomoSeconds(0);
          } else {
            setPomoMinutes(pomoMinutes - 1);
            setPomoSeconds(59);
          }
        } else {
          setPomoSeconds(pomoSeconds - 1);
        }
      }, 1000);
    } else {
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    }

    return () => {
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    };
  }, [timerActive, pomoMinutes, pomoSeconds, isBreak, updateStatsOnServer, focusLength, breakLength]);

  const toggleTimer = () => {
    setTimerActive(!timerActive);
  };

  const resetTimer = () => {
    setTimerActive(false);
    setIsBreak(false);
    setPomoMinutes(focusLength);
    setPomoSeconds(0);
  };

  // Soundscape mock visualizer bars state
  const visualizerBars = useMemo(() => Array.from({ length: 15 }, (_, i) => i), []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in" id="dashboard-container">
      
      {/* Anime Study Desk Hero banner */}
      <div className="relative overflow-hidden bg-slate-900 rounded-3xl border border-pink-500/20 text-white shadow-2xl">
        {/* Main Background Image - Using generated lofi study banner with safety opacity overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src="/src/assets/images/anime_study_hero_1779795591742.png" 
            alt="Anime study lofi scene"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-35 dark:opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-900/40" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 px-6 sm:px-12 py-12 md:py-20 max-w-2xl space-y-4">
          <div className="inline-flex items-center space-x-1 px-3 py-1 bg-pink-500/15 border border-pink-500/30 text-pink-300 rounded-full text-xs font-semibold uppercase tracking-wider font-mono">
            <Sparkles className="h-3 w-3 animate-pulse" />
            <span>Welcome back to Senpai Lab</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-pink-100 to-indigo-200 bg-clip-text text-transparent leading-none">
            {user ? `Welcome Back, ${user.name}!` : "Let's Study Better, Together!"}
          </h2>

          <p className="text-slate-300 text-sm sm:text-base max-w-lg leading-relaxed font-sans">
            Level up your knowledge! Upload lecture notes, compete in the Live Anime Quiz Arena, chat with custom study companion personas, and generate optimized learning schedules!
          </p>

          <div className="flex flex-wrap gap-3 pt-3">
            {user ? (
              <button
                id="hero-go-notes"
                onClick={() => setActiveTab("notes")}
                className="flex items-center space-x-2 px-5 py-3 text-sm font-semibold bg-gradient-to-r from-pink-500 to-rose-500 text-white cursor-pointer rounded-xl hover:from-pink-600 hover:to-rose-600 shadow-md shadow-pink-500/20 transition-all hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>Enter Study Room</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                id="hero-open-auth"
                onClick={onOpenAuth}
                className="flex items-center space-x-2 px-5 py-3 text-sm font-semibold bg-gradient-to-r from-pink-500 to-rose-500 text-white cursor-pointer rounded-xl hover:from-pink-600 hover:to-rose-600 shadow-md shadow-pink-500/20 transition-all hover:-translate-y-0.5"
              >
                <span>Initialize Hub Credentials</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              id="hero-go-chatbot"
              onClick={() => setActiveTab("chatbot")}
              className="flex items-center space-x-2 px-5 py-3 text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer rounded-xl border border-slate-700 transition-colors"
            >
              <Music className="h-4 w-4" />
              <span>Talk to Yuki Senpai</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Study Widgets & Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column 1 & 2: Pomodoro & Lofi Area */}
        <div className="lg:col-span-2 space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                   {/* Widget: Anime Pomodoro Timer */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-xs flex flex-col justify-between" id="pomodoro-widget">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-5 w-5 text-pink-500" />
                    <span className="text-sm font-semibold font-mono uppercase tracking-wide text-slate-700 dark:text-slate-300">
                      {isBreak ? "🌸 Zen Breather" : "🎯 Focus Hour"}
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 bg-pink-500/10 text-pink-500 dark:text-pink-400 font-mono rounded-full font-bold">
                    XP GAIN +{focusLength * 2}
                  </span>
                </div>
 
                {/* Big Circular Clock Display */}
                <div className="my-6 text-center">
                  <div className="inline-block relative">
                    <div className="text-5xl font-black font-mono tracking-tight text-slate-900 dark:text-white mb-1">
                      {String(pomoMinutes).padStart(2, "0")}:{String(pomoSeconds).padStart(2, "0")}
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {timerActive ? "FOCUS INTENSIFYING..." : "STANDBY"}
                    </p>
                  </div>
                </div>

                {/* Customizable Focus & Break durations configuration */}
                <div className="mt-2 mb-4 pt-4 border-t border-slate-100 dark:border-slate-800/60 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-sans font-medium">Focus Session:</span>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => handleFocusLengthChange(Math.max(5, focusLength - 5))}
                        disabled={timerActive}
                        className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-white hover:bg-pink-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-mono text-xs font-bold transition-all"
                      >
                        -
                      </button>
                      <span className="w-10 text-center font-bold text-slate-800 dark:text-slate-200 font-mono">
                        {focusLength}m
                      </span>
                      <button
                        onClick={() => handleFocusLengthChange(Math.min(180, focusLength + 5))}
                        disabled={timerActive}
                        className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-white hover:bg-pink-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-mono text-xs font-bold transition-all"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-sans font-medium">Zen Breather:</span>
                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => handleBreakLengthChange(Math.max(1, breakLength - 1))}
                        disabled={timerActive}
                        className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-white hover:bg-pink-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-mono text-xs font-bold transition-all"
                      >
                        -
                      </button>
                      <span className="w-10 text-center font-bold text-slate-800 dark:text-slate-200 font-mono">
                        {breakLength}m
                      </span>
                      <button
                        onClick={() => handleBreakLengthChange(Math.min(60, breakLength + 1))}
                        disabled={timerActive}
                        className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-white hover:bg-pink-500 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-mono text-xs font-bold transition-all"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pomodoro Controls */}
              <div className="flex justify-center space-x-3 mt-2">
                <button
                  id="timer-play-pause-btn"
                  onClick={toggleTimer}
                  className={`flex items-center space-x-1.5 px-4 py-2.5 rounded-xl cursor-pointer text-xs font-bold font-mono uppercase transition-all shadow-xs ${
                    timerActive
                      ? "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200"
                      : "bg-pink-500 text-white hover:bg-pink-600 shadow-md shadow-pink-500/15"
                  }`}
                >
                  {timerActive ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause Session</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Start Study</span>
                    </>
                  )}
                </button>

                <button
                  id="timer-reset-btn"
                  onClick={resetTimer}
                  className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer rounded-xl transition-colors"
                  title="Reset Timer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Widget: Lofi Soundscape Player & Active Media Center */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-xs flex flex-col justify-between min-h-[460px]" id="lofi-player-widget">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center space-x-2">
                    <Music className="h-5 w-5 text-indigo-500 animate-pulse" />
                    <span className="text-sm font-semibold font-mono uppercase tracking-wide text-slate-700 dark:text-slate-300">
                      Cozy Soundscape
                    </span>
                  </div>
                  {/* Visualizer bars that pulse when playing */}
                  <div className="flex space-x-0.5 items-end h-3.5">
                    {visualizerBars.map((bar) => (
                      <div
                        key={bar}
                        className={`w-0.5 bg-indigo-500 rounded-full transition-all duration-300 ${
                          isPlayingMusic ? "animate-bounce" : "h-1"
                        }`}
                        style={{
                          height: isPlayingMusic ? `${Math.floor(Math.random() * 8) + 4}px` : "3px",
                          animationDelay: `${bar * 90}ms`
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Vinyl Record Visual */}
                <div className="flex items-center space-x-4 my-2 p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-100 dark:border-slate-800/40">
                  <div className="relative">
                    <div className={`w-14 h-14 bg-slate-900 border-4 border-slate-800 rounded-full flex items-center justify-center shadow-md ${isPlayingMusic ? "animate-spin-slow" : ""}`}>
                      <Disc className="h-6 w-6 text-indigo-500/80" />
                    </div>
                    {/* Pulsing glow if playing */}
                    {isPlayingMusic && (
                      <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xs scale-105 animate-pulse -z-10" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-105 leading-clamp-1 truncate leading-tight">
                      {audioTracks[currentTrackIndex]?.title || "Silent Desk"}
                    </h4>
                    <p className="text-[10px] text-indigo-500 font-mono mt-0.5 mt-1">
                      {audioTracks[currentTrackIndex]?.author || "No track active"}
                    </p>
                    {audioTracks[currentTrackIndex]?.isSpotify && (
                      <span className="inline-block text-[8px] bg-emerald-500/15 text-emerald-500 font-mono px-1 rounded mt-1 font-bold">
                        SPOTIFY LINK
                      </span>
                    )}
                  </div>
                </div>

                {/* Navigation Tab Menu inside Soundscape widget */}
                <div className="flex space-x-2 border-b border-slate-100 dark:border-slate-800/80 mb-3 mt-4 text-[10.5px] font-mono">
                  <button
                    onClick={() => setActivePlayerTab("playlist")}
                    className={`pb-1.5 px-1 font-extrabold cursor-pointer transition-colors ${
                      activePlayerTab === "playlist"
                        ? "border-b-2 border-indigo-500 text-indigo-500"
                        : "text-slate-400 hover:text-slate-350"
                    }`}
                  >
                    TRACKS ({audioTracks.length})
                  </button>
                  <button
                    onClick={() => setActivePlayerTab("upload")}
                    className={`pb-1.5 px-1 font-extrabold cursor-pointer transition-colors ${
                      activePlayerTab === "upload"
                        ? "border-b-2 border-indigo-500 text-indigo-500"
                        : "text-slate-400 hover:text-slate-350"
                    }`}
                  >
                    UPLOAD MP3
                  </button>
                  <button
                    onClick={() => setActivePlayerTab("spotify")}
                    className={`pb-1.5 px-1 font-extrabold cursor-pointer transition-colors ${
                      activePlayerTab === "spotify"
                        ? "border-b-2 border-indigo-500 text-indigo-500"
                        : "text-slate-400 hover:text-slate-350"
                    }`}
                  >
                    SPOTIFY SYNC
                  </button>
                </div>

                {/* Tab Outputs Content */}
                <div className="max-h-[160px] overflow-y-auto pr-1 space-y-1.5 text-xs">
                  {activePlayerTab === "playlist" && (
                    <div className="space-y-1">
                      {audioTracks.map((track, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-between p-2 rounded-xl transition-all border ${
                            currentTrackIndex === idx
                              ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-500"
                              : "bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-950/40 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          <button
                            onClick={() => {
                              setCurrentTrackIndex(idx);
                              setIsPlayingMusic(true);
                            }}
                            className="flex items-center space-x-2 flex-1 text-left min-w-0"
                          >
                            <span className="font-mono text-[9px] w-4 opacity-60">
                              {idx + 1}.
                            </span>
                            <div className="truncate flex-1">
                              <p className="font-semibold text-xs truncate leading-none mb-0.5">
                                {track.title}
                              </p>
                              <p className="text-[9px] opacity-70 tracking-tight leading-none truncate">
                                {track.author}
                              </p>
                            </div>
                          </button>
                          
                          <div className="flex items-center space-x-1 pl-2">
                            <span className="text-[9px] font-mono text-slate-400">
                              {track.duration}
                            </span>
                            
                            {/* Deletion protection for standard initial lofi tracks */}
                            {idx >= 4 && (
                              <button
                                onClick={() => handleRemoveTrack(idx)}
                                className="p-1 hover:text-rose-500 cursor-pointer rounded transition-colors"
                                title="Remove track"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activePlayerTab === "upload" && (
                    <div className="space-y-3 p-1">
                      <p className="text-[10px] text-slate-550 dark:text-slate-400 leading-relaxed">
                        Customize your ambient background instantly. Upload custom audio tracks (MP3/WAV) to parse and stream directly inside your workspace:
                      </p>
                      
                      <label
                        htmlFor="audio-file-input"
                        className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl cursor-pointer text-center group transition-all"
                      >
                        <Upload className="h-5 w-5 text-indigo-400 mb-1 group-hover:scale-110 transition-transform" />
                        <span className="text-[10px] font-bold text-indigo-550 dark:text-indigo-400">
                          Click to select audio file
                        </span>
                        <span className="text-[9px] text-slate-400 mt-0.5">
                          Supports MP3, WAV, OGG (Max 25MB)
                        </span>
                        <input
                          id="audio-file-input"
                          type="file"
                          accept="audio/*"
                          onChange={handleAudioFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {activePlayerTab === "spotify" && (
                    <div className="space-y-3">
                      {!spotifyToken ? (
                        <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl text-center space-y-2 border border-slate-100 dark:border-slate-800/80">
                          <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-normal font-sans">
                            Connect your Spotify account to search active songs and import track audio previews directly into Study.Hub!
                          </p>
                          <button
                            onClick={handleConnectSpotify}
                            className="w-full py-1.5 px-3 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white text-[11px] font-bold rounded-lg font-mono flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                              <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.496 17.306c-.215.353-.676.47-1.026.257-2.837-1.734-6.406-2.126-10.612-1.166-.402.091-.802-.162-.893-.564-.092-.401.161-.802.564-.892 4.603-1.05 8.529-.611 11.705 1.334.349.214.464.675.262 1.031zm1.47-3.264c-.271.442-.85.586-1.293.315-3.248-1.996-8.2-2.573-12.032-1.409-.496.15-1.018-.129-1.17-.625-.151-.496.129-1.018.625-1.169 4.381-1.33 9.832-.686 13.555 1.6 1.443.272.585.851.315 1.288zm.124-3.39c-3.895-2.313-10.32-2.527-14.072-1.388-.598.181-1.226-.157-1.407-.755-.181-.598.157-1.226.755-1.407 4.314-1.311 11.405-1.066 15.897 1.6 1.543.513.593 1.15.176 1.406-.341.201-.849.076-1.349-.456z"/>
                            </svg>
                            Sync Spotify Account
                          </button>
                          
                          {spotifyErrorMessage && (
                            <p className="text-[9px] text-rose-500 font-mono mt-1 leading-normal">
                              Connection alert: {spotifyErrorMessage}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 p-2 rounded-xl text-[10px]">
                            <div className="flex items-center space-x-1.5 font-bold font-mono">
                              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                              <span>CONNECTED TO SPOTIFY</span>
                            </div>
                            <button
                              onClick={handleSpotifyDisconnect}
                              className="text-[9px] text-slate-400 hover:text-rose-500 font-mono flex items-center cursor-pointer"
                              title="Disconnect spotify account"
                            >
                              <LogOut className="h-2.5 w-2.5 mr-0.5" />
                              Disconnect
                            </button>
                          </div>

                          <div className="flex space-x-1">
                            <input
                              type="text"
                              placeholder="Search Spotify song titles..."
                              value={spotifySearchQuery}
                              onChange={(e) => setSpotifySearchQuery(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && searchSpotifyTracks()}
                              className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 p-1.5 px-2.5 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:border-indigo-500"
                            />
                            <button
                              onClick={searchSpotifyTracks}
                              disabled={isSearchingSpotify}
                              className="p-1.5 px-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white rounded-lg cursor-pointer transition-colors"
                            >
                              <Search className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {isSearchingSpotify ? (
                            <div className="text-center py-2 text-[10px] text-slate-400 animate-pulse font-mono flex items-center justify-center gap-1">
                              <Search className="h-3 w-3 animate-spin text-indigo-500" />
                              Searching Spotify API library...
                            </div>
                          ) : (
                            <div className="space-y-1 max-h-[140px] overflow-y-auto">
                              {spotifySearchResults.map((track) => (
                                <div
                                  key={track.id}
                                  className="flex items-center justify-between p-1.5 bg-slate-50 dark:bg-slate-950/40 rounded-lg border border-transparent hover:border-slate-100 dark:hover:border-slate-800/80 transition-all text-[11px]"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="font-bold truncate text-slate-800 dark:text-slate-105">
                                      {track.name}
                                    </p>
                                    <p className="text-[9.5px] text-slate-400 truncate mt-0.5">
                                      {track.artists?.[0]?.name || "Artist"}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => handleImportSpotifyTrack(track)}
                                    className="p-1 bg-indigo-500/10 hover:bg-indigo-500 hover:text-white text-indigo-500 cursor-pointer rounded transition-all ml-2"
                                    title="Import and enqueue track"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                              {spotifySearchResults.length === 0 && spotifySearchQuery && (
                                <p className="text-center py-2 text-[9.5px] text-slate-400 font-sans">
                                  No tracks found. Try general keywords!
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Music Player Controls footer region */}
              <div className="border-t border-slate-100 dark:border-slate-800/60 pt-3 mt-3">
                {/* 1. Progress Duration Seeker Bar */}
                <div className="space-y-1 mb-3">
                  <div className="flex items-center justify-between text-[9.5px] text-slate-400 font-mono">
                    <span>{formatTime(trackProgress)}</span>
                    <span className="text-[10px] text-slate-500 font-bold">
                      Track {currentTrackIndex + 1}/{audioTracks.length}
                    </span>
                    <span>{formatTime(trackDuration)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={trackDuration || 100}
                    value={trackProgress}
                    onChange={(e) => {
                      const seekTo = parseFloat(e.target.value);
                      setTrackProgress(seekTo);
                      if (audioRef.current) {
                        audioRef.current.currentTime = seekTo;
                      }
                    }}
                    className="w-full accent-indigo-500 cursor-pointer h-1 bg-slate-100 dark:bg-slate-950 rounded-lg appearance-none transition-all"
                  />
                </div>

                {/* 2. Controls & Volume Slider */}
                <div className="flex items-center justify-between text-[10px] font-mono gap-4">
                  {/* Volume Slider with Mute/Unmute Capability */}
                  <div className="flex items-center space-x-2 flex-1 max-w-[120px]" id="volume-control-container">
                    <button
                      onClick={() => {
                        const newVol = volume > 0 ? 0 : 0.8;
                        setVolume(newVol);
                      }}
                      className="text-slate-400 hover:text-indigo-500 transition-colors cursor-pointer"
                      title={volume > 0 ? "Mute" : "Unmute"}
                    >
                      <Volume2 className={`h-4 w-4 ${volume === 0 ? "text-slate-500 line-through" : "text-indigo-500"}`} />
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={volume}
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="w-full h-1 bg-slate-100 dark:bg-slate-950 accent-indigo-500 cursor-pointer rounded-lg appearance-none transition-all"
                      title={`Volume: ${Math.round(volume * 100)}%`}
                    />
                  </div>

                  {/* Navigation Buttons */}
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      id="prev-track-btn"
                      onClick={() => {
                        setCurrentTrackIndex((prev) => (prev === 0 ? audioTracks.length - 1 : prev - 1));
                      }}
                      className="p-1 px-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 font-mono transition-colors"
                    >
                      PREV
                    </button>

                    <button
                      id="play-ambient-music-btn"
                      onClick={() => setIsPlayingMusic(!isPlayingMusic)}
                      className="p-2 cursor-pointer bg-indigo-500 hover:bg-indigo-600 text-white rounded-full transition-all shadow-md shadow-indigo-500/10"
                    >
                      {isPlayingMusic ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                    </button>

                    <button
                      id="next-track-btn"
                      onClick={() => {
                        setCurrentTrackIndex((prev) => (prev === audioTracks.length - 1 ? 0 : prev + 1));
                      }}
                      className="p-1 px-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 font-mono transition-colors"
                    >
                      NEXT
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* study progress indicators */}
          <div className="bg-gradient-to-r from-pink-50 to-indigo-50 dark:from-slate-900/40 dark:to-indigo-950/20 p-6 rounded-2xl border border-pink-500/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <h4 className="font-semibold text-slate-800 dark:text-indigo-200 flex items-center gap-1.5 text-sm uppercase font-mono">
                <Flame className="h-4.5 w-4.5 text-orange-500" />
                Active Study Habit Tracker
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-lg">
                Your character gains XP and levels up upon completing quizzes, creating smart schedules, or compiling lesson folders. Keep the daily streak alive to earn extra multiplier points!
              </p>
            </div>

            <div className="flex items-center space-x-6 shrink-0 border-t md:border-t-0 border-pink-500/10 pt-4 md:pt-0">
              <div className="text-center font-mono">
                <span className="text-2xl font-black text-pink-500 block">
                  {user ? user.stats?.streak : 0}d
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold mt-[-2px]">
                  Streak
                </span>
              </div>
              <div className="text-center font-mono border-l border-pink-500/10 pl-5">
                <span className="text-2xl font-black text-indigo-500 block">
                  {user ? user.stats?.studyMinutes : 0}m
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold mt-[-2px]">
                  Focused
                </span>
              </div>
              <div className="text-center font-mono border-l border-pink-500/10 pl-5">
                <span className="text-2xl font-black text-rose-500 block">
                  {user ? user.stats?.quizzesCompleted : 0}
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold mt-[-2px]">
                  Quizzes
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* Column 3: Leaderboard Arena Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 p-6 shadow-xs flex flex-col justify-between" id="leaderboard-panel">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 font-sans tracking-tight">
                  Leaderboard Arena
                </h3>
              </div>
              <Award className="h-5 w-5 text-indigo-400" />
            </div>

            {isLoadingLeaderboard ? (
              <div className="space-y-4 py-8 text-center text-xs text-slate-400 font-mono animate-pulse">
                <span>RECONSTRUCTING ACADEMIC RANKINGS...</span>
              </div>
            ) : (
              <div className="space-y-3.5">
                {leaderboard.map((student, index) => {
                  const isTop3 = index < 3;
                  const rankColors = ["text-amber-500", "text-slate-400", "text-amber-800"];
                  const isCurUser = user && user.id === student.userId;

                  return (
                    <div
                      key={student.userId}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                        isCurUser
                          ? "bg-pink-500/10 border-pink-500/30 shadow-xs"
                          : "bg-slate-50/50 hover:bg-slate-50 dark:bg-slate-900/25 dark:hover:bg-slate-900/50 border-slate-100 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        {/* Rank index */}
                        <div className="w-5 text-center font-mono font-black text-xs shrink-0">
                          {isTop3 ? (
                            <span className={`text-base ${rankColors[index]}`}>
                              {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                            </span>
                          ) : (
                            <span className="text-slate-400">{index + 1}</span>
                          )}
                        </div>

                        {/* Avatar */}
                        <img
                          src={student.avatar}
                          alt={student.name}
                          className="h-8.5 w-8.5 rounded-full border border-slate-200 dark:border-slate-805 shrink-0 bg-slate-100 dark:bg-slate-800"
                          referrerPolicy="no-referrer"
                        />

                        {/* Name & streak */}
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1 leading-normal max-w-[110px]">
                            {student.name}
                            {isCurUser && (
                              <span className="text-[9px] bg-pink-500 text-white px-1.5 py-0.2 rounded-sm font-semibold font-mono">
                                YOU
                              </span>
                            )}
                          </p>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono flex items-center">
                            🔥 {student.streak}d streak
                          </span>
                        </div>
                      </div>

                      {/* Rank Stats */}
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold font-mono text-slate-700 dark:text-slate-200 block">
                          Lv.{student.level}
                        </span>
                        <span className="text-[10px] text-indigo-500 font-mono font-bold block mt-[-2px]">
                          {student.xp} XP
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/60 text-center">
            <p className="text-[10px] text-slate-400 font-mono tracking-tight uppercase">
              LEADERBOARD AUTO-REFRESHES AS YOU LEVEL UP
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
