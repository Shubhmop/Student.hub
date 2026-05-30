/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from "react";
import { Search, Folder, Plus, Upload, ThumbsUp, X, Sparkles, MessageCircle, FileText, ChevronRight, CornerDownRight } from "lucide-react";
import { Note, User } from "../types";

interface NotesHubProps {
  user: User | null;
  onOpenAuth: () => void;
  updateStatsOnServer: (xp: number, mins: number, solvedQuiz: boolean) => void;
}

export default function NotesHub({ user, onOpenAuth, updateStatsOnServer }: NotesHubProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<string>("All");
  const [isUploading, setIsUploading] = useState(false);
  const [activeNote, setActiveNote] = useState<Note | null>(null);

  // Doubt solver on active note
  const [doubtQuery, setDoubtQuery] = useState("");
  const [doubtAnswer, setDoubtAnswer] = useState("");
  const [solvingDoubt, setSolvingDoubt] = useState(false);

  // New Note Form States
  const [noteTitle, setNoteTitle] = useState("");
  const [noteSubject, setNoteSubject] = useState("Chemistry");
  const [noteDescription, setNoteDescription] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [fileAttached, setFileAttached] = useState<File | null>(null);
  const [submittingUpload, setSubmittingUpload] = useState(false);

  // Available subjects
  const subjects = useMemo(() => ["Chemistry", "Physics", "Computer Science", "Biology", "World History"], []);

  // Fetch all notes from API
  const fetchNotes = () => {
    fetch("/api/notes")
      .then((res) => res.json())
      .then((data) => setNotes(data))
      .catch((err) => console.error("Error loading notes:", err));
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  // Filter notes based on subject and search query
  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const matchSubject = selectedSubject === "All" || note.subject === selectedSubject;
      const matchSearch =
        note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSubject && matchSearch;
    });
  }, [notes, selectedSubject, searchQuery]);

  // Handle Note Likes
  const handleLike = (e: React.MouseEvent, noteId: string) => {
    e.stopPropagation();
    if (!user) {
      onOpenAuth();
      return;
    }
    const token = localStorage.getItem("anime-study-token");
    fetch(`/api/notes/${noteId}/like`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          // Update client notes state
          setNotes((prevNotes) =>
            prevNotes.map((n) => (n.id === noteId ? { ...n, likes: data.likes } : n))
          );
        }
      })
      .catch((err) => console.error("Like note failed:", err));
  };

  // Drag and Drop File Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setFileAttached(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFileAttached(e.target.files[0]);
    }
  };

  // Submit Upload Note
  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!noteTitle || !noteDescription) {
      alert("Please provide a Title and Description for the study notes.");
      return;
    }

    setSubmittingUpload(true);
    const token = localStorage.getItem("anime-study-token");

    // Convert attached file to base64 if available
    const postData = () => {
      const body = {
        title: noteTitle,
        subject: noteSubject,
        description: noteDescription,
        comments: noteContent || `Notes on ${noteTitle}. Subsystem analysis study core documentation compiled by ${user.name}.`,
        base64Data: "" // Optional demo base64
      };

      fetch("/api/notes/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      })
        .then((res) => res.json())
        .then((newNote) => {
          setSubmittingUpload(false);
          if (newNote.error) {
            alert(newNote.error);
            return;
          }
          // Success! Re-fetch notes, reset form, exit upload view, and bonus XP!
          fetchNotes();
          setNoteTitle("");
          setNoteDescription("");
          setNoteContent("");
          setFileAttached(null);
          setIsUploading(false);
          updateStatsOnServer(30, 0, false); // +30 XP for contributing
          alert("🎉 Notes uploaded successfully! You earned +30 XP Senpai bonus!");
        })
        .catch((err) => {
          console.error("Upload notes error:", err);
          setSubmittingUpload(false);
        });
    };

    if (fileAttached) {
      const reader = new FileReader();
      reader.onload = () => {
        postData();
      };
      reader.readAsDataURL(fileAttached);
    } else {
      postData();
    }
  };

  // Trigger Doubt Solver AI Question
  const askDoubtSolver = () => {
    if (!doubtQuery.trim()) return;
    setSolvingDoubt(true);
    setDoubtAnswer("");

    fetch("/api/chatbot/doubt-solver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: doubtQuery,
        contextText: activeNote?.contentText || activeNote?.description
      })
    })
      .then((res) => res.json())
      .then((data) => {
        setSolvingDoubt(false);
        setDoubtAnswer(data.text);
      })
      .catch((err) => {
        console.error("Doubt solver failed:", err);
        setSolvingDoubt(false);
      });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in" id="notes-hub-container">
      
      {/* Search and Subject Action Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 shadow-xs">
        
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            id="notes-search-input"
            type="text"
            placeholder="Search study notes, formulas, topics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/25 dark:text-white"
          />
        </div>

        {/* Filter Badges & Upload trigger */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            id={`filter-all`}
            onClick={() => setSelectedSubject("All")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              selectedSubject === "All"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                : "bg-slate-50 dark:bg-slate-950 text-slate-500 hover:bg-slate-100"
            }`}
          >
            All Subjects
          </button>
          {subjects.map((sub) => (
            <button
              key={sub}
              id={`filter-${sub.replace(/\s+/g, "-")}`}
              onClick={() => setSelectedSubject(sub)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                selectedSubject === sub
                  ? "bg-pink-500 text-white shadow-xs"
                  : "bg-slate-50 dark:bg-slate-950 text-slate-500 hover:bg-slate-100"
              }`}
            >
              {sub}
            </button>
          ))}

          <button
            id="trigger-upload-btn"
            onClick={() => {
              if (!user) {
                onOpenAuth();
              } else {
                setIsUploading(true);
              }
            }}
            className="ml-auto md:ml-2 flex items-center space-x-1.5 px-4.5 py-1.8 text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-indigo-500 cursor-pointer rounded-xl hover:from-pink-600 hover:to-indigo-600 transition-all shadow-md shadow-pink-500/10 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>Upload Notes</span>
          </button>
        </div>

      </div>

      {/* Grid: Study Notes Folders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="notes-grid-layout">
        {filteredNotes.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-slate-950 p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800/80">
            <Folder className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-500 font-mono uppercase tracking-wide">
              No study folders found matching "{searchQuery}"
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Be the first to upload lecture handouts and notes for this workspace!
            </p>
          </div>
        ) : (
          filteredNotes.map((note) => (
            <div
              key={note.id}
              onClick={() => {
                setActiveNote(note);
                setDoubtAnswer("");
                setDoubtQuery("");
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 hover:border-pink-500/30 p-5 rounded-2xl shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between h-48"
              id={`note-card-${note.id}`}
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] px-2.5 py-1 bg-pink-500/10 text-pink-500 dark:text-pink-400 font-mono font-bold uppercase rounded-md">
                    {note.subject}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {note.fileSize}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-pink-500 transition-colors line-clamp-1 truncate text-wrap leading-tight">
                  {note.title}
                </h4>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-2 leading-relaxed">
                  {note.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-800/60 pt-3.1 mt-3.5">
                <span className="text-[11px] text-slate-400 dark:text-slate-400 truncate max-w-[140px] leading-normal font-mono">
                  By {note.uploaderName}
                </span>

                <button
                  id={`like-btn-${note.id}`}
                  onClick={(e) => handleLike(e, note.id)}
                  className="flex items-center space-x-1 px-2.5 py-1.1 bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 hover:text-pink-505 rounded-lg border border-slate-100 dark:border-slate-800 transition-colors cursor-pointer group/like text-[11px] font-mono"
                >
                  <ThumbsUp className="h-3.5 w-3.5 group-hover/like:scale-110" />
                  <span>{note.likes}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: UPLOAD NEW NOTES */}
      {isUploading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative max-h-[90vh] flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-4">
                <div className="flex items-center space-x-2">
                  <Upload className="h-5 w-5 text-pink-500" />
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 font-sans tracking-tight">
                    Upload Study Notes Folder
                  </h3>
                </div>
                <button
                  id="close-upload-modal"
                  onClick={() => setIsUploading(false)}
                  className="text-slate-400 hover:text-slate-500 p-1 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                {/* Subject & Title */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase mb-1">
                      Subject Arena
                    </label>
                    <select
                      id="upload-subject-select"
                      value={noteSubject}
                      onChange={(e) => setNoteSubject(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 text-xs rounded-lg dark:text-white"
                    >
                      {subjects.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase mb-1">
                      Note Title
                    </label>
                    <input
                      id="upload-title-input"
                      type="text"
                      placeholder="e.g., Mitosis Cell Subdivision Diagrams"
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 text-xs rounded-lg dark:text-white"
                      required
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase mb-1">
                    Folder Summary / Description
                  </label>
                  <textarea
                    id="upload-desc-textarea"
                    placeholder="Provide a quick reference summary of the textbook chapters or study notes content..."
                    value={noteDescription}
                    onChange={(e) => setNoteDescription(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 text-xs rounded-lg dark:text-white"
                    required
                  ></textarea>
                </div>

                {/* Rich text Content */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase mb-1">
                    Study Notes Core Body (Text source for Doubt solver AI)
                  </label>
                  <textarea
                    id="upload-content-textarea"
                    placeholder="Paste or type the textbook theorem text, core formulae, or summary notes. This core source allows the study companions to act as responsive tutors!"
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    rows={4}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 text-xs rounded-lg dark:text-white font-mono"
                  ></textarea>
                </div>

                {/* Drag and drop Area */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 font-mono uppercase mb-1">
                    Attach notes PDF or TXT
                  </label>
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-pink-500 bg-slate-50/50 dark:bg-slate-950/50 rounded-xl p-4 text-center cursor-pointer relative"
                  >
                    <input
                      id="upload-file-picker"
                      type="file"
                      accept=".pdf,.txt,.docx"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <FileText className="h-8 w-8 text-slate-400 mx-auto mb-1.5" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {fileAttached ? fileAttached.name : "Drag and drop study sheet PDF or Click to Select"}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {fileAttached ? `${(fileAttached.size / 1024).toFixed(1)} KB` : "Supports PDF, TXT and DOCX up to 10MB"}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                  <button
                    id="cancel-upload-btn"
                    type="button"
                    onClick={() => setIsUploading(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer rounded-lg rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    id="submit-upload-btn"
                    type="submit"
                    disabled={submittingUpload}
                    className="px-4.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-pink-500 to-indigo-500 cursor-pointer rounded-lg rounded-xl shadow-xs"
                  >
                    {submittingUpload ? "Uploading Folder..." : "Compile & Publish (+30 XP)"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: SELECTED NOTE & AI DOUBT SOLVER */}
      {activeNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative max-h-[92vh] flex flex-col justify-between">
            
            {/* Header */}
            <div>
              <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4">
                <div>
                  <span className="text-[10px] px-2.5 py-0.5 bg-pink-500/15 border border-pink-500/30 text-pink-500 dark:text-pink-400 font-mono rounded-full font-bold uppercase tracking-wider">
                    {activeNote.subject}
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 font-sans tracking-tight mt-1">
                    {activeNote.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Uploaded by {activeNote.uploaderName} on {activeNote.date}
                  </p>
                </div>
                <button
                  id="close-active-note-modal"
                  onClick={() => setActiveNote(null)}
                  className="text-slate-400 hover:text-slate-500 p-1.5 cursor-pointer bg-slate-50 dark:bg-slate-800 rounded-lg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Two-Column split: Document summary vs AI Doubt Solver */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[50vh] overflow-y-auto pr-1">
                
                {/* Column 1: Document notes body */}
                <div className="space-y-4 pr-2 border-r border-slate-100 dark:border-slate-800/60 max-h-full overflow-y-auto">
                  <div>
                    <h5 className="text-xs font-black text-slate-400 font-mono uppercase tracking-widest mb-1">
                      Folder Description
                    </h5>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50/50 dark:bg-slate-950/50 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                      {activeNote.description}
                    </p>
                  </div>

                  <div>
                    <h5 className="text-xs font-black text-slate-400 font-mono uppercase tracking-widest mb-1.5">
                      Notes Body Content (Reference)
                    </h5>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-mono bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 whitespace-pre-wrap">
                      {activeNote.contentText || "No core text parsed. Use AI query companion chat to find related formulas."}
                    </p>
                  </div>
                </div>

                {/* Column 2: AI Doubt Solver Tutors */}
                <div className="flex flex-col justify-between h-full bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/60">
                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[35vh]">
                    <div className="flex items-center space-x-1 px-3 py-1 bg-gradient-to-r from-pink-500/10 to-indigo-500/10 border border-pink-500/10 rounded-lg text-[10.5px] font-bold text-pink-500 font-mono uppercase tracking-wider">
                      <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                      <span>Yuki-senpai's AI Doubt Solver Solver</span>
                    </div>

                    {/* Chat Bubble flow */}
                    <div className="space-y-3 pt-1">
                      <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 p-3 rounded-xl shadow-xs">
                        <p className="text-[11px] font-mono text-pink-500 font-bold mb-0.5 uppercase">YUKI-SENPAI</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-normal">
                          Ask me any question or formula doubt about this note. I will search the document's facts and explain nicely!
                        </p>
                      </div>

                      {doubtAnswer && (
                        <div className="bg-pink-50/50 dark:bg-pink-950/20 border border-pink-500/20 p-3.5 rounded-xl shadow-xs animate-fade-in whitespace-pre-wrap leading-relaxed">
                          <p className="text-[11px] font-mono text-pink-500 font-bold mb-1 uppercase flex items-center gap-1">
                            <CornerDownRight className="h-3.5 w-3.5" />
                            EXPLANATION ATTAINED
                          </p>
                          <p className="text-xs text-slate-700 dark:text-slate-200">
                            {doubtAnswer}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* doubt chat enter input */}
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-3 mt-3 flex items-center space-x-2">
                    <input
                      id="doubt-solver-query-input"
                      type="text"
                      placeholder="Ask, e.g., Explain SN1 substitution step mechanism..."
                      value={doubtQuery}
                      onChange={(e) => setDoubtQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") askDoubtSolver();
                      }}
                      className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 text-xs rounded-lg dark:text-white"
                    />
                    <button
                      id="submit-doubt-query-btn"
                      onClick={askDoubtSolver}
                      disabled={solvingDoubt}
                      className="px-3.5 py-1.8 text-xs font-bold text-white bg-pink-500 hover:bg-pink-600 cursor-pointer rounded-lg rounded-xl transition-colors shadow-xs"
                    >
                      {solvingDoubt ? "Thinking..." : "Solve"}
                    </button>
                  </div>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-4 mt-4 text-xs">
              <span className="text-slate-400 font-mono">
                Academic reference folder size: {activeNote.fileSize}
              </span>

              <button
                id="active-note-liked-indicator-btn"
                onClick={(e) => handleLike(e, activeNote.id)}
                className="flex items-center space-x-1 text-slate-500 bg-slate-50 dark:bg-slate-900 px-3 py-1 border rounded-lg cursor-pointer hover:text-pink-500 text-xs font-mono"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{activeNote.likes} Likes</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
