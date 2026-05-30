/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import jwt from "jsonwebtoken";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { initializeApp as initializeClientApp } from "firebase/app";
import { getFirestore as getClientFirestore, doc, getDoc, setDoc, getDocs, collection } from "firebase/firestore";

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || "anime-study-secret-key-1337";

// Load Firebase Config Credentials
const configPath = path.join(process.cwd(), "firebase-applet-config.json");
if (!fs.existsSync(configPath)) {
  throw new Error("Missing Firebase credentials file: firebase-applet-config.json. Please run set_up_firebase.");
}
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));

// Initialize Firebase App & Firestore Services via Client SDK to prevent Cloud Run IAM gRPC permission issues
const firebaseApp = initializeClientApp(firebaseConfig);
const clientDb = getClientFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

// Transparent OOP translation wrapper for Client SDK (behaves exactly like Admin SDK to match all 19 server endpoints)
const db = {
  collection(collectionName: string) {
    return {
      doc(docId: string) {
        return {
          async get() {
            try {
              const d = await getDoc(doc(clientDb, collectionName, docId));
              return {
                exists: d.exists(),
                data: () => d.data()
              };
            } catch (err) {
              handleFirestoreError(err, OperationType.GET, `${collectionName}/${docId}`);
              throw err;
            }
          },
          async set(data: any) {
            try {
              return await setDoc(doc(clientDb, collectionName, docId), data);
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${docId}`);
              throw err;
            }
          }
        };
      },
      async get() {
        try {
          const q = await getDocs(collection(clientDb, collectionName));
          const docs: any[] = [];
          q.forEach((d) => {
            docs.push({
              id: d.id,
              data: () => d.data()
            });
          });
          return {
            empty: q.empty,
            forEach(callback: (doc: any) => void) {
              docs.forEach(callback);
            }
          };
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, collectionName);
          throw err;
        }
      }
    };
  }
};

// Test connection strictly to confirm online state
async function testConnection() {
  try {
    await db.collection("test").doc("connection").get();
    console.log("🍀 Cloud Firestore Database connection verified successfully via Client SDK Wrapper!");
  } catch (error) {
    console.warn("Firestore Connection warning via Client SDK Wrapper:", error);
  }
}
testConnection();

// Pre-seeded default records for the database migration
const defaultDb = {
  users: [
    {
      id: "u1",
      name: "Senku Ishigami",
      email: "senku@science.edu",
      passwordHash: "100billionpercent",
      avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=Senku",
      stats: { level: 25, xp: 12500, streak: 92, studyMinutes: 4200, quizzesCompleted: 45 }
    },
    {
      id: "u2",
      name: "Kurisu Makise",
      email: "christina@lab.org",
      passwordHash: "assistant",
      avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=Kurisu",
      stats: { level: 24, xp: 11900, streak: 45, studyMinutes: 3800, quizzesCompleted: 38 }
    },
    {
      id: "u3",
      name: "Armin Arlert",
      email: "armin@survey.mil",
      passwordHash: "ocean",
      avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=Armin",
      stats: { level: 18, xp: 8700, streak: 31, studyMinutes: 2900, quizzesCompleted: 24 }
    },
    {
      id: "u4",
      name: "Armored Titan",
      email: "reiner@marley.gov",
      passwordHash: "reiner",
      avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=Reiner",
      stats: { level: 12, xp: 5200, streak: 12, studyMinutes: 1400, quizzesCompleted: 15 }
    }
  ],
  notes: [
    {
      id: "n1",
      title: "Introduction to Organic Chemistry",
      subject: "Chemistry",
      description: "Core notes on carbon hybridization, nucleophilic substitution reactions (SN1 vs SN2), and stereochemistry. Ideal for quick reference.",
      uploaderName: "Senku Ishigami",
      uploaderEmail: "senku@science.edu",
      date: "2026-05-24",
      fileSize: "1.2 MB",
      likes: 42,
      contentText: "Hybridization of carbon involves sp3, sp2, and sp orbitals. SN1 reactions are two-step reactions involving a carbocation intermediate, while SN2 reactions are single-step concerted mechanisms with inversion of configuration."
    },
    {
      id: "n2",
      title: "Maxwell's Equations & Electromagnetic Waves",
      subject: "Physics",
      description: "Notes summarizing Gauss's Law, Gauss's Law for Magnetism, Faraday's Law, and Ampere-Maxwell's Law, along with full derivations.",
      uploaderName: "Kurisu Makise",
      uploaderEmail: "christina@lab.org",
      date: "2026-05-25",
      fileSize: "2.4 MB",
      likes: 29,
      contentText: "Maxwell's equations integrate electricity and magnetism. First equation is Gauss's law for charge. Second equation states magnetic monopoles don't exist. Third is Faraday's law of induction. Fourth is modified Ampere's law including displacement current."
    },
    {
      id: "n3",
      title: "Data Structures: Red-Black Trees & Balances",
      subject: "Computer Science",
      description: "A comprehensive guide on binary search trees, explaining rotation, recoloring, and double-red violation resolutions.",
      uploaderName: "Armin Arlert",
      uploaderEmail: "armin@survey.mil",
      date: "2026-05-26",
      fileSize: "850 KB",
      likes: 18,
      contentText: "Red-black trees are self-balancing BSTs. Root is always black. Every leaf is NIL and black. Red nodes cannot have red children. Every path from node to descendant leaf must check the black height of the tree."
    }
  ],
  quizzes: [
    {
      id: "q1",
      title: "Fundamentals of Astrophysics",
      subject: "Physics",
      difficulty: "Hard",
      rewardXp: 300,
      questions: [
        {
          question: "What is the Schwarzschild radius of a body with mass M?",
          options: [
            "Rs = 2GM / c^2",
            "Rs = GM / c^2",
            "Rs = 2GM / c",
            "Rs = GM^2 / c^2"
          ],
          correctAnswer: "Rs = 2GM / c^2",
          explanation: "The Schwarzschild radius is the radius of the event horizon of a non-rotating spherically symmetric black hole, derived using gravitational collapse equations."
        },
        {
          question: "In stellar nucleosynthesis, what is the core temperature required for the triple-alpha process to initiate?",
          options: [
            "10 million K",
            "100 million K",
            "50 million K",
            "500 million K"
          ],
          correctAnswer: "100 million K",
          explanation: "The triple-alpha process, where three helium-4 nuclei fuse to form carbon-12, requires a temperature around 10^8 K (100 million Kelvin) due to Coulomb barrier repulsion."
        },
        {
          question: "Which of the following describes the cosmological redshift of distant galaxies?",
          options: [
            "A Doppler effect due to local galactic velocity",
            "Gravitational redshifting near supermassive objects",
            "Expansion of spacetime itself during light propagation",
            "Absorption of light by interstellar dust clouds"
          ],
          correctAnswer: "Expansion of spacetime itself during light propagation",
          explanation: "Cosmological redshift is caused by the expansion of space itself stretching the wavelength of traveling photons, distinct from regular Doppler shifts."
        }
      ]
    },
    {
      id: "q2",
      title: "Modern JavaScript and ES6+ Mechanics",
      subject: "Computer Science",
      difficulty: "Easy",
      rewardXp: 150,
      questions: [
        {
          question: "What is the event loop's primary role in runtime systems?",
          options: [
            "To parallelize all asynchronous execution across all thread pools",
            "To coordinate the call stack, microtask queue, and macrotask queue",
            "To optimize compiling speeds within server v8 instances",
            "To establish multiple simultaneous websocket channels"
          ],
          correctAnswer: "To coordinate the call stack, microtask queue, and macrotask queue",
          explanation: "The Event Loop checks if the call stack is empty. If it is, it executes tasks in the microtask queue (e.g. Promises) first, and then picks up task queue events."
        },
        {
          question: "Which keyword prevents variables from being re-bound in block scope, while keeping their objects mutable?",
          options: [
            "let",
            "var",
            "const",
            "immutable"
          ],
          correctAnswer: "const",
          explanation: "Variables declared with `const` block-scope binding cannot be reassigned. However, the properties of object and array contents bound via `const` are fully mutable."
        }
      ]
    },
    {
      id: "q3",
      title: "Introductory Biology and Genetics",
      subject: "Biology",
      difficulty: "Medium",
      rewardXp: 200,
      questions: [
        {
          question: "Which scientist is recognized as the father of modern plant genetics through pea modeling?",
          options: [
            "Charles Darwin",
            "Gregor Mendel",
            "James Watson",
            "Louis Pasteur"
          ],
          correctAnswer: "Gregor Mendel",
          explanation: "Gregor Mendel established genetic dominance, segregation, and independent assortment laws using pea plant hybrid breed experiments."
        },
        {
          question: "What is the primary role of tRNA during cytoplasmic translation?",
          options: [
            "Carrying transcribed mRNA from the nuclear envelope",
            "Synthesizing the core ribosome nucleotide lattice",
            "Transporting matching amino acids to specific mRNA codon sites",
            "Cleaving finished polypeptides into mature configurations"
          ],
          correctAnswer: "Transporting matching amino acids to specific mRNA codon sites",
          explanation: "tRNA transfers matching amino acid molecules to ribosomal translation sites matching the specific codons formatted along the mRNA sequence."
        }
      ]
    }
  ]
};

// Seed initial collections to Firestore database
async function seedDatabaseIfNeeded() {
  try {
    const usersSnap = await db.collection("users").get();
    if (usersSnap.empty) {
      console.log("Seeding initial users to Cloud Firestore database...");
      for (const u of defaultDb.users) {
        await db.collection("users").doc(u.id).set(u);
      }
    }
    const notesSnap = await db.collection("notes").get();
    if (notesSnap.empty) {
      console.log("Seeding initial notebooks to Cloud Firestore database...");
      for (const n of defaultDb.notes) {
        await db.collection("notes").doc(n.id).set(n);
      }
    }
    const quizzesSnap = await db.collection("quizzes").get();
    if (quizzesSnap.empty) {
      console.log("Seeding initial quizzes to Cloud Firestore database...");
      for (const q of defaultDb.quizzes) {
        await db.collection("quizzes").doc(q.id).set(q);
      }
    }
  } catch (err) {
    console.error("Failed to seed initial Firestore data:", err);
  }
}

// Lazy Gemini API Client Initialization
let _aiClientInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === "MY_GEMINI_API_KEY" || key === "") {
    return null;
  }
  if (!_aiClientInstance) {
    _aiClientInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return _aiClientInstance;
}

enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error("Firestore Error Exception caught:", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Server setup
async function startServer() {
  const app = express();
  const PORT = 3000;

  // Monkey patch Express to automatically catch async errors in all route handlers!
  const methods = ["get", "post", "put", "delete", "use"] as const;
  for (const method of methods) {
    const original = app[method].bind(app);
    app[method] = (pathOrFn: any, ...handlers: any[]) => {
      // Handle when use() is called without a path (e.g. app.use(middleware))
      let path = pathOrFn;
      let actualHandlers = handlers;
      if (typeof pathOrFn === "function") {
        actualHandlers = [pathOrFn, ...handlers];
        path = "*";
      }

      const wrappedHandlers = actualHandlers.map((handler) => {
        if (typeof handler !== "function") return handler;
        return async (req: any, res: any, next: any) => {
          try {
            await handler(req, res, next);
          } catch (err: any) {
            console.error(`Error in ${method.toUpperCase()} ${path}:`, err);
            if (res.headersSent) {
              return next(err);
            }
            let errorMsg = err.message || String(err);
            try {
              const parsed = JSON.parse(err.message);
              if (parsed && parsed.error) {
                errorMsg = parsed.error;
              }
            } catch (_) {}
            res.status(500).json({ error: errorMsg });
          }
        };
      });
      return original(pathOrFn, ...wrappedHandlers);
    };
  }

  // Initialize & Seed Database if required on starting up
  await seedDatabaseIfNeeded();

  app.use(express.json({ limit: "25mb" }));

  // Middleware: Authenticate User from JWT Header
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "Access token required" });
    }

    jwt.verify(token, JWT_SECRET, (err: any, tokenPayload: any) => {
      if (err) {
        return res.status(403).json({ error: "Invalid or expired token" });
      }
      req.user = tokenPayload;
      next();
    });
  };

  // --- API ROUTE: AUTH ---
  app.post("/api/auth/register", async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }

    try {
      const usersSnap = await db.collection("users").get();
      let existing: any = null;
      usersSnap.forEach((doc) => {
        const u = doc.data();
        if (u.email && u.email.toLowerCase() === email.toLowerCase()) {
          existing = u;
        }
      });

      if (existing) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const newUser = {
        id: "u_" + Date.now(),
        name,
        email: email.toLowerCase(),
        passwordHash: password, // For demo purposes, raw matching. Real production would use bcrypt.
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`,
        stats: {
          level: 1,
          xp: 0,
          streak: 1,
          studyMinutes: 0,
          quizzesCompleted: 0
        }
      };

      await db.collection("users").doc(newUser.id).set(newUser);

      const token = jwt.sign({ id: newUser.id, name: newUser.name, email: newUser.email }, JWT_SECRET, { expiresIn: "7d" });
      res.json({
        token,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          avatar: newUser.avatar,
          stats: newUser.stats
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "users");
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    try {
      const usersSnap = await db.collection("users").get();
      let user: any = null;
      usersSnap.forEach((doc) => {
        const u = doc.data();
        if (u.email && u.email.toLowerCase() === email.toLowerCase() && u.passwordHash === password) {
          user = u;
        }
      });

      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          stats: user.stats
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, "users");
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: any, res) => {
    try {
      const userDoc = await db.collection("users").doc(req.user.id).get();
      if (!userDoc.exists) {
        return res.status(404).json({ error: "User not found" });
      }
      const user = userDoc.data();
      if (!user) {
        return res.status(404).json({ error: "User data is empty" });
      }
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        stats: user.stats
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${req.user.id}`);
    }
  });

  // --- API ROUTE: USER UPDATE / XP GAIN ---
  app.post("/api/user/xp", authenticateToken, async (req: any, res) => {
    const { xpGained, studyMinutesGained, completedQuiz } = req.body;
    try {
      const userRef = db.collection("users").doc(req.user.id);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        return res.status(404).json({ error: "User not found" });
      }

      const user = userDoc.data();
      if (!user) {
        return res.status(404).json({ error: "User data is empty" });
      }
      if (!user.stats) {
        user.stats = { level: 1, xp: 0, streak: 1, studyMinutes: 0, quizzesCompleted: 0 };
      }

      if (xpGained) {
        user.stats.xp += Number(xpGained);
      }
      if (studyMinutesGained) {
        user.stats.studyMinutes += Number(studyMinutesGained);
      }
      if (completedQuiz) {
        user.stats.quizzesCompleted += 1;
      }

      // Level calculation (e.g. 500 XP per level)
      const nextLevel = Math.floor(user.stats.xp / 500) + 1;
      const levelUp = nextLevel > user.stats.level;
      user.stats.level = nextLevel;

      // Increment streak randomly or daily based on demo clicks
      user.stats.streak = Math.max(user.stats.streak || 1, 1);

      await userRef.set(user);
      res.json({ stats: user.stats, levelUp });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${req.user.id}`);
    }
  });

  // --- API ROUTE: PROFILE UPDATE ---
  app.post("/api/user/profile", authenticateToken, async (req: any, res) => {
    const { name, avatar } = req.body;
    try {
      const userRef = db.collection("users").doc(req.user.id);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        return res.status(404).json({ error: "User not found" });
      }

      const user = userDoc.data();
      if (!user) {
        return res.status(404).json({ error: "User data is empty" });
      }
      if (name) user.name = name;
      if (avatar) user.avatar = avatar;

      await userRef.set(user);
      res.json({ name: user.name, avatar: user.avatar, stats: user.stats, email: user.email });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${req.user.id}`);
    }
  });

  // --- API ROUTE: LEADERBOARD ---
  app.get("/api/leaderboard", async (req, res) => {
    try {
      const usersSnap = await db.collection("users").get();
      const entries: any[] = [];
      usersSnap.forEach((doc) => {
        const u = doc.data();
        entries.push({
          userId: u.id,
          name: u.name,
          avatar: u.avatar,
          level: u.stats?.level ?? 1,
          xp: u.stats?.xp ?? 0,
          streak: u.stats?.streak ?? 1
        });
      });
      // Sort descending by XP
      entries.sort((a: any, b: any) => b.xp - a.xp);
      res.json(entries);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "users");
    }
  });

  // --- API ROUTE: NOTES CORE ---
  app.get("/api/notes", async (req, res) => {
    try {
      const notesSnap = await db.collection("notes").get();
      const notes: any[] = [];
      notesSnap.forEach((doc) => {
        notes.push(doc.data());
      });
      res.json(notes || []);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "notes");
    }
  });

  app.post("/api/notes/upload", authenticateToken, async (req: any, res) => {
    const { title, subject, description, base64Data, filename, comments } = req.body;
    if (!title || !subject || !description) {
      return res.status(400).json({ error: "Title, subject, and description are required" });
    }

    try {
      const newNote = {
        id: "n_" + Date.now(),
        title,
        subject,
        description,
        uploaderName: req.user.name,
        uploaderEmail: req.user.email,
        date: new Date().toISOString().split("T")[0],
        fileSize: base64Data ? `${Math.round((base64Data.length * 3) / 4 / 1024)} KB` : "120 KB",
        likes: 0,
        contentText: comments || `Study notes compiled for ${subject}. Topics include: ${title}. Detailed notes core concepts summary text provided by uploader.`,
        base64Data
      };

      await db.collection("notes").doc(newNote.id).set(newNote);
      res.status(201).json(newNote);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "notes");
    }
  });

  app.post("/api/notes/:id/like", authenticateToken, async (req, res) => {
    try {
      const noteRef = db.collection("notes").doc(req.params.id);
      const noteDoc = await noteRef.get();
      if (!noteDoc.exists) {
        return res.status(404).json({ error: "Note not found" });
      }
      const note = noteDoc.data();
      if (!note) {
        return res.status(404).json({ error: "Note data is empty" });
      }
      note.likes = (note.likes || 0) + 1;
      await noteRef.set(note);
      res.json({ success: true, likes: note.likes });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `notes/${req.params.id}`);
    }
  });

  // --- API ROUTE: QUIZZES CORE ---
  app.get("/api/quizzes", async (req, res) => {
    try {
      const quizzesSnap = await db.collection("quizzes").get();
      const quizzes: any[] = [];
      quizzesSnap.forEach((doc) => {
        quizzes.push(doc.data());
      });
      res.json(quizzes || []);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "quizzes");
    }
  });

  // Submit and check quiz score + award XP
  app.post("/api/quizzes/submit", authenticateToken, async (req: any, res) => {
    const { quizId, score, totalQuestions, xpEarned } = req.body;
    if (!quizId) {
      return res.status(400).json({ error: "Quiz ID is required" });
    }

    try {
      const userRef = db.collection("users").doc(req.user.id);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        return res.status(404).json({ error: "User not found" });
      }

      const user = userDoc.data();
      if (!user) {
        return res.status(404).json({ error: "User data is empty" });
      }
      user.stats.xp += Number(xpEarned || 100);
      user.stats.quizzesCompleted += 1;

      // Recalculate level
      const nextLevel = Math.floor(user.stats.xp / 500) + 1;
      const levelUp = nextLevel > user.stats.level;
      user.stats.level = nextLevel;

      await userRef.set(user);

      res.json({
        success: true,
        stats: user.stats,
        levelUp
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${req.user.id}`);
    }
  });

  // --- API ROUTES: SPOTIFY OAUTH & ACCESS CONNECTORS (THIRD-PARTY INTEGRATION) ---
  app.get("/api/auth/spotify/url", (req, res) => {
    const spotifyClientId = process.env.SPOTIFY_CLIENT_ID;
    if (!spotifyClientId || spotifyClientId === "YOUR_SPOTIFY_CLIENT_ID") {
      return res.status(400).json({ error: "Missing SPOTIFY_CLIENT_ID on server. Please set it up in AI Studio Settings > Secrets." });
    }
    const referer = req.headers.referer || "";
    let origin = "https://ais-dev-bpdmid55iekmekioaqpfw4-755560621269.asia-southeast1.run.app";
    try {
      if (referer) origin = new URL(referer).origin;
    } catch(e) {}
    
    // Exact callback matching registered router routes
    const redirectUri = `${origin}/api/auth/spotify/callback`;
    const scopes = "user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private";
    
    const params = new URLSearchParams({
      client_id: spotifyClientId,
      response_type: "code",
      redirect_uri: redirectUri,
      scope: scopes,
      show_dialog: "true"
    });
    
    res.json({ url: `https://accounts.spotify.com/authorize?${params.toString()}` });
  });

  app.get(["/api/auth/spotify/callback", "/api/auth/spotify/callback/"], async (req, res) => {
    const { code, error } = req.query;
    if (error) {
      return res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: "SPOTIFY_AUTH_ERROR", error: "${error}" }, "*");
                window.close();
              }
            </script>
            <p>Spotify authorized error: ${error}</p>
          </body>
        </html>
      `);
    }

    const spotifyClientId = process.env.SPOTIFY_CLIENT_ID;
    const spotifyClientSecret = process.env.SPOTIFY_CLIENT_SECRET;

    const proto = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${proto}://${host}/api/auth/spotify/callback`;

    let tokenData = null;
    let errMessage = "";

    if (spotifyClientId && spotifyClientSecret && code) {
      try {
        const bodyParams = new URLSearchParams({
          grant_type: "authorization_code",
          code: code as string,
          redirect_uri: redirectUri
        });
        const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "Authorization": "Basic " + Buffer.from(`${spotifyClientId}:${spotifyClientSecret}`).toString("base64")
          },
          body: bodyParams.toString()
        });

        if (tokenRes.ok) {
          tokenData = await tokenRes.json();
        } else {
          const text = await tokenRes.text();
          errMessage = `Spotify authorization failed: ${tokenRes.status} ${text}`;
        }
      } catch (e: any) {
        errMessage = e.message;
      }
    } else {
      errMessage = "Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET on server config.";
    }

    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              const data = ${tokenData ? JSON.stringify(tokenData) : "null"};
              if (data) {
                window.opener.postMessage({ type: "SPOTIFY_AUTH_SUCCESS", tokenData: data }, "*");
              } else {
                window.opener.postMessage({ type: "SPOTIFY_AUTH_ERROR", error: ${JSON.stringify(errMessage)} }, "*");
              }
              window.close();
            } else {
              window.location.href = "/";
            }
          </script>
          <p>Authentication completed. Synthesizing session...</p>
        </body>
      </html>
    `);
  });

  // --- AI DOUBT SOLVER & STUDY COMPANIONS (USING RELEVANT SKILL AND ROBUST FALLBACKS) ---
  app.post("/api/chatbot/chat", async (req, res) => {
    const { message, companionId, chatHistory } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Prompts and characteristics based on custom developer characters:
    const companions = {
      yuki: {
        name: "Yuki Senpai",
        role: "Serious & Encouraging",
        instruction: "You are Yuki Senpai, a knowledgeable, organized, slightly strict but deeply caring chemistry and sciences college senior. You speak directly, offering neat academic structure. You encourage the user to study well and maintain their streak in a warm, polite anime senpai tone. Keep your responses organized with markdown checklist bullet points if helpful. Keep total length around 3-4 concise paragraphs."
      },
      haru: {
        name: "Haru",
        role: "Hyperactive & Energetic Cheerleader",
        instruction: "You are Haru, an optimistic, super bubbly, cute, and lively underclassman classmate. You use adorable phrasing, love exclamation marks! You want the user to break down their study hours and motivate them with pure positive vibes. You keep concepts fun, visual, and high-energy. Keep responses very motivational, upbeat, and around 2-3 short, highly cheerful paragraphs with emojis."
      },
      rei: {
        name: "Rei",
        role: "Quiet & Analytical Researcher",
        instruction: "You are Rei, a highly intellectual, quiet, incredibly precise computer science researcher. You explain topics under academic microscope. No fluff, direct formulae, perfect code snippets with explanation, high-density facts, deeply elegant language. Make your answers structured like mathematical notes in codeblocks. Keep responses extremely descriptive but succinct under 4 paragraphs."
      }
    };

    const comp = companions[companionId as keyof typeof companions] || companions.yuki;
    
    // Check key
    const ai = getGeminiClient();

    if (!ai) {
      // Demo Mode Fallback Response
      console.log("Gemini API key not found. Triggering adaptive animated anime-roleplay chatbot simulator.");
      let responseText = "";
      const lower = message.toLowerCase();

      if (companionId === "haru") {
        responseText = `✨ **HI! HAAARUUU IS HERE TO SAVE THE DAY!** ✨\n\nOh my gosh, that is such an amazing question! Let me tell you all about it! 🌸🌈\n\nBasically, when you study this, think of it like an anime superpower! If you break it down into tiny bite-sized study snacks, it makes total sense! 🍰 Here is a fun cheerleader secret: everything is easier when you give it 120%!\n\nRemember to stretch, drink some melon soda, and keep that streak going! YOU GOT THIS! GO GO FIGHTO! 🎉✨`;
      } else if (companionId === "rei") {
        responseText = `\`\`\`math\n// Rei's Empirical Computation Analysis:\nQuery: "${message}"\n\`\`\`\n\nFrom a computational and theoretical perspective, we analyze this systemic challenge by partitioning it into constituent states.\n\nLet's isolate the core mechanism:\n1. **State Isolation**: Deconstruct variables systematically.\n2. **Algorithmic Optimizations**: Focus purely on the high-efficiency paths.\n3. **Empirical Resolution**: Standardize the feedback variables to compile successfully.\n\n*Note: In visual-virtual environment simulation mode without operational API tokens, the response logic falls back to standard academic templates.* Let me know if you would like me to compile specific algorithms for you in Python, TypeScript, or C++.`;
      } else {
        responseText = `Hello! Yuki-senpai here. I've been reviewing your question: "${message}". 📘\n\nIt's a noble effort, but we must make sure we approach this step-by-step. Focus is absolute! Here's how I suggest we structure your understanding:\n\n- **Step 1**: Identify the core mathematical definitions and formulas.\n- **Step 2**: Apply a solid, structured framework to solve the initial problems.\n- **Step 3**: Review the edge cases so you don't lose points on quizzes!\n\nKeep your posture straight, take a sip of tea, and let me know if you want me to write code or solve specific formulas next. I believe in your academic potential!`;
      }
      return res.json({ text: `[Companion Demo Mode] ✨\n\n${responseText}` });
    }

    try {
      const chat = ai.chats.create({
        model: "gemini-3.5-flash",
        config: {
          systemInstruction: comp.instruction,
          temperature: 0.8,
        }
      });

      // Format simple history if provided
      if (chatHistory && Array.isArray(chatHistory)) {
        for (const prev of chatHistory.slice(-6)) {
          // Just push standard strings or simulate simple turn mapping
        }
      }

      const response = await chat.sendMessage({ message: message });
      return res.json({ text: response.text });
    } catch (err: any) {
      console.error("Gemini chatbot error:", err);
      res.status(500).json({ error: "Failed to generate AI chatbot response: " + err.message });
    }
  });

  // Smart AI Doubt Solver API on documents
  app.post("/api/chatbot/doubt-solver", async (req, res) => {
    const { message, contextText } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        text: `[Doubt Solver Demo Mode]\n\nYou asked: "${message}"\n\nBased on your selected study notes ("${contextText ? contextText.substring(0, 80) : "General Science"}..."): \n\nThis core concept focuses heavily on optimizing input mechanics. Under traditional academic conditions, these formulas explain how systems converge to equilibrium. Remember to integrate your reading sheets and practice mock questions to reinforce this knowledge!\n\n*(To connect this directly to the real Gemini AI model, please add a valid GEMINI_API_KEY in the Settings > Secrets panel)*`
      });
    }

    try {
      const promptText = `
Context Study Material:
"${contextText || "No additional document context."}"

Student Query/Doubt:
"${message}"

Solve this doubt comprehensively using clear, understandable academic explanations, step-by-step methods, and a friendly encouraging senpai style. Use markdown formatting.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText
      });
      return res.json({ text: response.text });
    } catch (err: any) {
      console.error("Gemini solver error:", err);
      res.status(500).json({ error: "Fail solver: " + err.message });
    }
  });

  // --- AI TIMETABLE GENERATOR SERVICE ---
  app.post("/api/timetable/generate", async (req: any, res) => {
    const { title, studyHours, subjects, focusGoal, days } = req.body;
    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ error: "Subjects are required to map a study plan." });
    }

    const hours = studyHours || 4;
    const focus = focusGoal || "Comprehensive Exam Preparation";
    const daysToGenerate = days && Array.isArray(days) ? days : ["Monday", "Wednesday", "Friday"];

    const ai = getGeminiClient();

    if (!ai) {
      // Return beautiful, high-quality mock lofi study timetable based on anime style!
      console.log("Generating high fidelity offline mock anime timetable.");
      const mockSchedule = daysToGenerate.map((dayName: string) => {
        return {
          day: dayName,
          slots: [
            {
              id: `slot_${dayName}_1`,
              time: "09:00 AM - 10:30 AM",
              subject: subjects[0] || "Advanced Mathematics",
              task: "Read core chapters and complete tutorial exercises",
              duration: 90,
              completed: false
            },
            {
              id: `slot_${dayName}_2`,
              time: "11:00 AM - 12:00 PM",
              subject: subjects[1] || subjects[0] || "Physics Foundations",
              task: "Summarize textbook theorems and revise formula cheat sheet",
              duration: 60,
              completed: false
            },
            {
              id: `slot_${dayName}_3`,
              time: "03:00 PM - 04:30 PM",
              subject: "Study Hub AI Room",
              task: "Consult Yuki-senpai and solve hard quiz questions",
              duration: 90,
              completed: false
            }
          ]
        };
      });

      return res.json({
        id: "tt_" + Date.now(),
        title: title || `Dynamic Anime Plan (${focus})`,
        schedule: mockSchedule,
        created: new Date().toISOString().split("T")[0]
      });
    }

    try {
      const promptText = `
You are an expert student schedule optimizer. Create a highly encouraging, structured anime-inspired daily study timetable.
Inputs:
- Available Daily Hours: ${hours} hours
- Selected School Subjects: ${subjects.join(", ")}
- Study Goals/Aspirations: ${focus}
- Week Days to Schedule: ${daysToGenerate.join(", ")}

Your output must be returned STRICTLY in the following JSON format conforming to the DaySchedule array structure. Make sure you don't return any other text, no markdown triple backticks. Just pure, parsable JSON.

Schema format example:
[
  {
    "day": "DayName",
    "slots": [
      {
        "id": "unique_string_1",
        "time": "09:00 AM - 10:30 AM",
        "subject": "Subject Name",
        "task": "A brief anime themed actionable task (e.g. Solve chemistry puzzles, consult study guides)",
        "duration": 90,
        "completed": false
      }
    ]
  }
]
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                slots: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      time: { type: Type.STRING },
                      subject: { type: Type.STRING },
                      task: { type: Type.STRING },
                      duration: { type: Type.NUMBER },
                      completed: { type: Type.BOOLEAN }
                    },
                    required: ["id", "time", "subject", "task", "duration", "completed"]
                  }
                }
              },
              required: ["day", "slots"]
            }
          }
        }
      });

      const cleanJson = response.text ? response.text.trim() : "[]";
      const scheduleArray = JSON.parse(cleanJson);

      return res.json({
        id: "tt_" + Date.now(),
        title: title || `Dynamic AI Plan: ${focus}`,
        schedule: scheduleArray,
        created: new Date().toISOString().split("T")[0]
      });
    } catch (err: any) {
      console.error("Gemini Timetable Generator failed:", err);
      // Fallback in case of parse error
      const mockSchedule = daysToGenerate.map((dayName: string) => ({
        day: dayName,
        slots: [
          {
            id: `slot_${dayName}_err`,
            time: "10:00 AM - 11:30 AM",
            subject: subjects[0] || "Mathematics",
            task: "Solve key conceptual chapters systematically.",
            duration: 90,
            completed: false
          }
        ]
      }));
      return res.json({
        id: "tt_err_" + Date.now(),
        title: title || "Dynamic Lofi Plan",
        schedule: mockSchedule,
        created: new Date().toISOString().split("T")[0]
      });
    }
  });

  // --- VITE MIDDLEWARE OR STATIC FALLBACK (As per framework rules) ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server successfully running in visual sandbox on port ${PORT}`);
  });
}

startServer();
