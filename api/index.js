// api/index.ts
import express from "express";
import cors from "cors";

// backend/studentRouter.ts
import { Router as Router8 } from "express";

// backend/routes/profile.ts
import { Router } from "express";

// backend/db.ts
import fs from "fs";
import path from "path";
var DB_PATH = path.resolve(process.cwd(), "backend", "db.json");
function readDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return {};
    }
    const data = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading db.json, returning empty structure:", err);
    return {};
  }
}
function writeDb(data) {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing db.json:", err);
  }
}

// backend/authHelper.ts
function getStudentContext(authHeader) {
  const token = (authHeader || "").replace("Bearer ", "").trim();
  const db = readDb();
  const students = db.students || [];
  const promotions = db.promotions || [];
  const courses = db.courses || [];
  let studentId = "usr-etudiant-01";
  if (token === "fake-jwt-token-etudiant-222") {
    studentId = "usr-etudiant-02";
  } else if (token === "fake-jwt-token-etudiant-223") {
    studentId = "usr-etudiant-03";
  }
  const student = students.find((s) => s.id === studentId);
  if (!student) return null;
  const promotion = promotions.find((p) => p.id === student.promotion_id) || {
    id: "p-1",
    name: "221-GL",
    filiere: "Master 1 GL",
    faculte: "Sciences & Technologies"
  };
  const studentCourses = courses.filter((c) => c.promotion_id === promotion.id);
  return {
    student,
    promotion,
    courses: studentCourses
  };
}

// backend/routes/profile.ts
var profileRouter = Router();
profileRouter.get("/profile", (req, res) => {
  const context = getStudentContext(req.headers.authorization || "");
  if (!context) {
    res.status(404).json({ error: "Student profile not found" });
    return;
  }
  const { student, promotion } = context;
  res.json({
    name: student.name,
    matricule: student.matricule,
    promotion: promotion.name,
    filiere: promotion.filiere,
    faculte: promotion.faculte,
    average: student.average,
    gpa: student.gpa,
    mood: student.mood
  });
});
profileRouter.post("/mood", (req, res) => {
  const { mood } = req.body;
  const context = getStudentContext(req.headers.authorization || "");
  if (!context) {
    res.status(404).json({ error: "Student profile not found" });
    return;
  }
  const db = readDb();
  if (db.students) {
    const idx = db.students.findIndex((s) => s.id === context.student.id);
    if (idx !== -1) {
      db.students[idx].mood = mood;
      writeDb(db);
    }
  }
  res.json({ success: true, mood });
});

// backend/routes/attendance.ts
import { Router as Router2 } from "express";
var attendanceRouter = Router2();
attendanceRouter.get("/attendances", (req, res) => {
  const context = getStudentContext(req.headers.authorization || "");
  if (!context) {
    res.status(404).json({ error: "Student context not found" });
    return;
  }
  const db = readDb();
  const list = db.attendances || [];
  const filtered = list.filter((a) => a.student_id === context.student.id);
  res.json(filtered);
});
attendanceRouter.post("/attendances", (req, res) => {
  const { type, method, location, salle } = req.body;
  const context = getStudentContext(req.headers.authorization || "");
  if (!context) {
    res.status(404).json({ error: "Student context not found" });
    return;
  }
  const db = readDb();
  if (!db.attendances) {
    db.attendances = [];
  }
  const newLog = {
    id: "att-" + Date.now(),
    student_id: context.student.id,
    // Relational Foreign Key
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    type: type || "arriv\xE9e",
    method: method || "QR Code",
    status: "Valid\xE9 d'office",
    salle: salle || "Amphi A",
    location: location || "Dakar Campus - Coordonn\xE9es GPS: 14.6937, -17.4441"
  };
  db.attendances.unshift(newLog);
  writeDb(db);
  res.json({ success: true, item: newLog });
});

// backend/routes/homework.ts
import { Router as Router3 } from "express";
var homeworkRouter = Router3();
homeworkRouter.get("/homeworks", (req, res) => {
  const context = getStudentContext(req.headers.authorization || "");
  if (!context) {
    res.status(404).json({ error: "Student context not found" });
    return;
  }
  const db = readDb();
  const list = db.homeworks || [];
  const courses = db.courses || [];
  const studentCourseIds = new Set(context.courses.map((c) => c.id));
  const filtered = list.filter((t) => studentCourseIds.has(t.course_id));
  const joined = filtered.map((t) => {
    const course = courses.find((c) => c.id === t.course_id);
    const courseName = course ? course.titre : "Cours";
    return {
      ...t,
      cours: courseName,
      coursLabel: courseName
    };
  });
  res.json(joined);
});
homeworkRouter.post("/homeworks/:id/submit", (req, res) => {
  const { id } = req.params;
  const { fileName, comments } = req.body;
  const db = readDb();
  if (!db.homeworks) {
    db.homeworks = [];
  }
  const idx = db.homeworks.findIndex((t) => t.id === id);
  if (idx !== -1) {
    db.homeworks[idx].statut = "soumis";
    if (!db.homeworks[idx].submittedFiles) {
      db.homeworks[idx].submittedFiles = [];
    }
    db.homeworks[idx].submittedFiles.push(fileName || "rendu_final_etudiant.zip");
    const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
    db.homeworks[idx].deadlineStr = `Fini le ${dateStr}`;
    db.homeworks[idx].comments = comments || "";
    writeDb(db);
    res.json({ success: true, task: db.homeworks[idx] });
  } else {
    res.status(404).json({ error: "Homework task not found" });
  }
});

// backend/routes/live.ts
import { Router as Router4 } from "express";
var liveRouter = Router4();
liveRouter.get("/live-sessions", (req, res) => {
  const context = getStudentContext(req.headers.authorization || "");
  if (!context) {
    res.status(404).json({ error: "Student context not found" });
    return;
  }
  const db = readDb();
  const list = db.liveSessions || [];
  const courses = db.courses || [];
  const professors = db.professors || [];
  const studentCourseIds = new Set(context.courses.map((c) => c.id));
  const filtered = list.filter((s) => studentCourseIds.has(s.course_id) || s.status === "active");
  const joined = filtered.map((s) => {
    const course = courses.find((c) => c.id === s.course_id);
    const prof = course ? professors.find((p) => p.id === course.professeur_id) : null;
    return {
      id: s.id,
      course_id: s.course_id,
      title: s.title,
      startTime: s.startTime,
      endTime: s.endTime,
      status: s.status,
      attendeesCount: s.attendeesCount,
      thumbnail: s.thumbnail,
      hlsUrl: s.hlsUrl,
      reactions: s.reactions || { heart: 0, like: 0, clap: 0, mindblown: 0 },
      chatMessages: s.chatMessages || [],
      courseName: s.courseName || (course ? course.titre : "Cours"),
      teacherName: s.teacherName || (prof ? prof.name : "Professeur")
    };
  });
  res.json(joined);
});
liveRouter.post("/live-sessions", (req, res) => {
  const { courseName, teacherName, title, meetUrl } = req.body;
  const db = readDb();
  if (!db.liveSessions) db.liveSessions = [];
  db.liveSessions = db.liveSessions.map((s) => {
    if (s.status === "active") return { ...s, status: "finished" };
    return s;
  });
  let finalMeetUrl = meetUrl;
  if (!finalMeetUrl) {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const rand = (n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    finalMeetUrl = `https://meet.google.com/${rand(3)}-${rand(4)}-${rand(3)}`;
  }
  const courses = db.courses || [];
  let matchedCourse = courses.find((c) => (c.titre || "").toLowerCase() === (courseName || "").toLowerCase());
  if (!matchedCourse && courseName) {
    matchedCourse = courses.find(
      (c) => (c.titre || "").toLowerCase().includes(courseName.toLowerCase()) || courseName.toLowerCase().includes((c.titre || "").toLowerCase())
    );
  }
  const courseId = matchedCourse ? matchedCourse.id : "c-3";
  const newSession = {
    id: "live-" + Date.now(),
    course_id: courseId,
    title: title || "Cours Magistral Interactif",
    startTime: (/* @__PURE__ */ new Date()).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    endTime: "",
    status: "active",
    attendeesCount: 0,
    thumbnail: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=500&auto=format&fit=crop&q=60",
    hlsUrl: finalMeetUrl,
    reactions: { heart: 0, like: 0, clap: 0, mindblown: 0 },
    chatMessages: [],
    courseName,
    teacherName
  };
  db.liveSessions.push(newSession);
  writeDb(db);
  res.status(201).json(newSession);
});
liveRouter.delete("/live-sessions/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  if (db.liveSessions) {
    db.liveSessions = db.liveSessions.filter((s) => s.id !== id);
    writeDb(db);
  }
  res.json({ success: true });
});

// backend/routes/liveInteractions.ts
import { Router as Router5 } from "express";
var liveInteractionsRouter = Router5();
liveInteractionsRouter.post("/live-sessions/:id/reaction", (req, res) => {
  const { id } = req.params;
  const { type } = req.body;
  const db = readDb();
  const idx = db.liveSessions?.findIndex((s) => s.id === id);
  if (idx !== void 0 && idx !== -1) {
    const session = db.liveSessions[idx];
    if (!session.reactions) {
      session.reactions = { heart: 0, like: 0, clap: 0, mindblown: 0 };
    }
    if (type && type in session.reactions) {
      session.reactions[type] = (session.reactions[type] || 0) + 1;
    }
    writeDb(db);
    res.json({ success: true, reactions: session.reactions });
  } else {
    res.status(404).json({ error: "Live session not found" });
  }
});
liveInteractionsRouter.post("/live-sessions/:id/chat", (req, res) => {
  const { id } = req.params;
  const { user, text } = req.body;
  const db = readDb();
  const idx = db.liveSessions?.findIndex((s) => s.id === id);
  if (idx !== void 0 && idx !== -1) {
    const s = db.liveSessions[idx];
    if (!s.chatMessages) {
      s.chatMessages = [];
    }
    const activeUser = user || db.students?.[0]?.name || "\xC9colier Anonyme";
    const now = /* @__PURE__ */ new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const newMsg = {
      id: "msg-" + Date.now(),
      user: activeUser,
      text: text || "",
      timestamp: timeStr,
      isTeacher: false
    };
    s.chatMessages.push(newMsg);
    writeDb(db);
    res.json({ success: true, message: newMsg });
  } else {
    res.status(404).json({ error: "Live session not found" });
  }
});

// backend/routes/courses.ts
import { Router as Router6 } from "express";
var coursesRouter = Router6();
coursesRouter.get("/courses", (req, res) => {
  const context = getStudentContext(req.headers.authorization || "");
  if (!context) {
    res.status(404).json({ error: "Student context not found" });
    return;
  }
  const db = readDb();
  const professors = db.professors || [];
  const studentCourses = context.courses.map((c) => {
    const prof = professors.find((p) => p.id === c.professeur_id);
    return {
      id: c.id,
      titre: c.titre,
      coefficient: c.coefficient,
      progress: c.progress,
      unites: c.unites,
      professeur: prof ? prof.name : "Professeur",
      prochain_cours: c.prochain_cours
    };
  });
  res.json(studentCourses);
});
coursesRouter.post("/courses/:id/progress", (req, res) => {
  const { id } = req.params;
  const { progress } = req.body;
  const db = readDb();
  if (!db.courses) db.courses = [];
  const idx = db.courses.findIndex((c) => c.id === id);
  if (idx !== -1) {
    db.courses[idx].progress = progress;
    writeDb(db);
    res.json({ success: true, course: db.courses[idx] });
  } else {
    res.status(404).json({ error: "Course not found" });
  }
});

// backend/routes/tutor.ts
import { Router as Router7 } from "express";
import { GoogleGenAI } from "@google/genai";
var tutorRouter = Router7();
var aiClient = null;
function getAiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
    }
  }
  return aiClient;
}
tutorRouter.post("/tutor/chat", async (req, res) => {
  const { message, history } = req.body;
  if (!message) {
    res.status(400).json({ error: "Le message est requis" });
    return;
  }
  const db = readDb();
  const grades = db.grades || [];
  const courses = db.courses || [];
  const homeworks2 = db.homeworks || [];
  const attendances = db.attendances || [];
  const getAvg = (g) => (g.cc + g.examen) / 2;
  const overallAvg = grades.length > 0 ? (grades.reduce((acc, g) => acc + getAvg(g), 0) / grades.length).toFixed(2) : "15.42";
  const sortedGrades = [...grades].sort((a, b) => getAvg(a) - getAvg(b));
  const weakest = sortedGrades[0]?.module || "Cybersecurity Essentials";
  const strongest = sortedGrades[sortedGrades.length - 1]?.module || "Ethics in Technology";
  const gradesInfo = grades.map((g) => {
    const avg = getAvg(g).toFixed(2);
    return `- ${g.module} (Enseignant: ${g.prof}): Note CC: ${g.cc}/20, Note Examen: ${g.examen}/20, Moyenne: ${avg}/20 (Moyenne promotion: ${g.moyPromo}/20)`;
  }).join("\n");
  const homeworksInfo = homeworks2.map((h) => {
    return `- ${h.titre} [Statut: ${h.statut}] (Date limite: ${h.deadlineStr}, Prio: ${h.prio}, Note si not\xE9: ${h.note || "N/A"})`;
  }).join("\n");
  const coursesInfo = courses.map((c) => {
    return `- ${c.titre} (Coef: ${c.coefficient}, Progr\xE8s: ${c.progress}%) [Sujets: ${c.unites?.join(", ")}]`;
  }).join("\n");
  const absencesCount = attendances.filter((a) => a.status === "Refus\xE9").length;
  const presencesCount = attendances.filter((a) => a.status !== "Refus\xE9").length;
  const systemInstruction = `Tu es le "Tuteur IA de l'\xC9cole 221", un conseiller p\xE9dagogique d'exception et mentor acad\xE9mique d\xE9vou\xE9.
Tu disposes d'un acc\xE8s en temps r\xE9el au dossier de l'\xE9tudiant nomm\xE9 Assane Diop (matricule: #221-M382).

Voici ses notes et donn\xE9es extraites en temps r\xE9el de la plateforme de l'\xC9cole 221 :
- Moyenne g\xE9n\xE9rale : ${overallAvg}/20
- Point fort principal : ${strongest}
- Point faible / Axe d'am\xE9lioration principal : ${weakest}

D\xC9TAIL COMPLET DE SES NOTES :
${gradesInfo}

TRAVAUX PRATIQUES & DEVOIRS ACTUELS :
${homeworksInfo}

PROGRAMMES DE COURS SUIVIS :
${coursesInfo}

ASSIDUIT\xC9 & PR\xC9SENCE :
- Pr\xE9sences valid\xE9es : ${presencesCount}
- Absences / Refus d'acc\xE8s : ${absencesCount}

TES ROLES ET INSTRUCTIONS :
1. ANALYSE PERSONNALIS\xC9E : Identifie et discute de ses faiblesses en d\xE9tails. Propose-lui des solutions d'\xE9tude adapt\xE9es et pr\xE9cises. Encourage-le \xE0 travailler sur sa mati\xE8re la plus faible (${weakest}) pour remonter son niveau.
2. MEMORISATION & METHODE : Propose-lui des astuces de m\xE9morisation efficaces, de la m\xE9thodologie ou de petits exercices rapides d'entra\xEEnement sous forme de questions-r\xE9ponses interactives.
3. ENCOURAGEMENT : Reste motivant, professionnel, pr\xE9cis et chaleureux. Utilise toujours le pr\xE9nom Assane pour t'adresser \xE0 lui.
4. FORMATAGE EXCELLENT : Formate tes r\xE9ponses de mani\xE8re claire avec du Markdown (mots importants en gras **, listes, codes blocks).`;
  try {
    const ai = getAiClient();
    const { file } = req.body;
    const getLocalResponse = (msg, fileData) => {
      const lower = msg.toLowerCase();
      if (fileData) {
        return `Bonjour Assane ! J'ai bien re\xE7u votre fichier **${fileData.name}** (${fileData.mimeType}). 

Voici une analyse et un **r\xE9sum\xE9 d'apprentissage** :

- **Type de contenu** : ${fileData.mimeType.split("/")[0].toUpperCase()}
- **Sujets principaux d\xE9tect\xE9s** : M\xE9thodologie \xC9cole 221, concepts avanc\xE9s et points de r\xE9vision strat\xE9giques.
- **Plan de r\xE9vision** : R\xE9visez ce document attentivement et concentrez-vous sur l'application pratique pour remonter votre moyenne g\xE9n\xE9rale de **${overallAvg}/20**.

*Quelle partie du document souhaitez-vous que je vous explique en d\xE9tail ?*`;
      }
      if (lower.includes("quiz") || lower.includes("question") || lower.includes("test")) {
        return `Bonjour Assane ! C'est votre **Tuteur IA**. Faisons un quiz d'entra\xEEnement rapide sur votre mati\xE8re cible : **${weakest}**.

**Question 1 :** Quel est le principe fondamental pour am\xE9liorer l'efficacit\xE9 dans cette mati\xE8re ?

*R\xE9pondez \xE0 cette question et je vous guiderai pas \xE0 pas !*`;
      }
      if (lower.includes("r\xE9vision") || lower.includes("planning") || lower.includes("\xE9tude") || lower.includes("aide")) {
        return `Bonjour Assane ! C'est votre **Tuteur IA**. En analysant vos notes en temps r\xE9el, votre moyenne est de **${overallAvg}/20**.

Votre point faible actuel est **${weakest}**.

**Mon plan d'attaque personnalis\xE9 :**
1. Consacrez 45 minutes par jour aux concepts de **${weakest}**.
2. R\xE9visez vos travaux pratiques r\xE9cents pour am\xE9liorer votre CC.
3. Entra\xEEnez-vous avec des mini-quiz interactifs.

*Souhaitez-vous qu'on commence un quiz d'entra\xEEnement sur ${weakest} ?*`;
      }
      return `Bonjour Assane ! En tant que **Tuteur IA de l'\xC9cole 221**, je suis ravi de vous accompagner.

D'apr\xE8s votre dossier :
- \u{1F4C8} **Moyenne actuelle** : ${overallAvg}/20
- \u{1F31F} **Votre point fort** : ${strongest}
- \u26A0\uFE0F **Votre axe d'am\xE9lioration** : ${weakest}

Comment puis-je vous aider aujourd'hui ? N'h\xE9sitez pas \xE0 me poser une question de cours ou \xE0 importer un fichier de r\xE9vision.`;
    };
    if (!ai) {
      console.warn("GEMINI_API_KEY is missing. Using high-fidelity local tutor engine.");
      res.json({ text: getLocalResponse(message, file) });
      return;
    }
    const contents = [];
    if (history && Array.isArray(history)) {
      history.forEach((h) => {
        contents.push({
          role: h.role === "user" ? "user" : "model",
          parts: [{ text: h.text }]
        });
      });
    }
    const userParts = [];
    if (file) {
      userParts.push({
        inlineData: {
          mimeType: file.mimeType,
          data: file.data
        }
      });
      userParts.push({
        text: `[L'\xE9tudiant a joint le fichier: "${file.name}" (Mime-Type: ${file.mimeType})]

${message}`
      });
    } else {
      userParts.push({ text: message });
    }
    contents.push({
      role: "user",
      parts: userParts
    });
    const modelsToTry = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
    let apiResponse = null;
    let apiSuccess = false;
    for (const modelName of modelsToTry) {
      try {
        console.log(`Attempting generation with model: ${modelName}`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            temperature: 0.7
          }
        });
        if (response && response.text) {
          apiResponse = response;
          apiSuccess = true;
          console.log(`Success with model: ${modelName}`);
          break;
        }
      } catch (err) {
        console.warn(`Model ${modelName} failed or unavailable:`, err);
      }
    }
    if (apiSuccess && apiResponse) {
      res.json({ text: apiResponse.text });
    } else {
      console.warn("All Gemini API models failed or returned empty. Falling back to local high-fidelity engine.");
      res.json({ text: getLocalResponse(message, file) });
    }
  } catch (error) {
    console.error("Critical error in tutor route, using local fallback:", error);
    const overallAvg2 = "15.42";
    const weakest2 = "Cybersecurity Essentials";
    res.json({
      text: `Bonjour Assane ! Notre service de connexion avec l'IA subit actuellement une forte demande.

Je reste disponible en mode local pour vous aider \xE0 progresser dans vos mati\xE8res comme **${weakest2}**.

*Que souhaitez-vous r\xE9viser ensemble aujourd'hui ?*`
    });
  }
});

// backend/studentRouter.ts
var studentRouter = Router8();
studentRouter.use(profileRouter);
studentRouter.use(attendanceRouter);
studentRouter.use(homeworkRouter);
studentRouter.use(liveRouter);
studentRouter.use(liveInteractionsRouter);
studentRouter.use(coursesRouter);
studentRouter.use(tutorRouter);

// backend/routes/auth.ts
import { Router as Router9 } from "express";
var authRouter = Router9();
authRouter.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email et mot de passe requis" });
    return;
  }
  const simulatedUsers = [
    {
      email: "admin@ecole221.sn",
      password: "passer",
      user: { id: "usr-admin-01", nom: "Sylla", prenom: "Admin", email: "admin@ecole221.sn", role: "ADMIN" },
      token: "fake-jwt-token-admin-12345"
    },
    {
      email: "etudiant221@gmail.com",
      password: "ecole221",
      user: { id: "usr-etudiant-01", nom: "Diop", prenom: "Assane", email: "etudiant221@gmail.com", role: "ETUDIANT" },
      token: "fake-jwt-token-etudiant-221"
    },
    {
      email: "etudiant222@gmail.com",
      password: "ecole221",
      user: { id: "usr-etudiant-02", nom: "Sow", prenom: "Fatou", email: "etudiant222@gmail.com", role: "ETUDIANT" },
      token: "fake-jwt-token-etudiant-222"
    },
    {
      email: "etudiant223@gmail.com",
      password: "ecole221",
      user: { id: "usr-etudiant-03", nom: "Ndiaye", prenom: "Malick", email: "etudiant223@gmail.com", role: "ETUDIANT" },
      token: "fake-jwt-token-etudiant-223"
    },
    {
      email: "admin221@gmail.com",
      password: "ecole221",
      user: { id: "usr-admin-02", nom: "Ba", prenom: "Mariama", email: "admin221@gmail.com", role: "ADMIN" },
      token: "fake-jwt-token-admin-221"
    },
    {
      email: "professeur221@gmail.com",
      password: "ecole221",
      user: { id: "usr-prof-01", nom: "Cheikh Anta", prenom: "Dr.", email: "professeur221@gmail.com", role: "PROFESSEUR" },
      token: "fake-jwt-token-prof-221"
    },
    {
      email: "professeur222@gmail.com",
      password: "ecole221",
      user: { id: "usr-prof-02", nom: "Seynabou", prenom: "Mme.", email: "professeur222@gmail.com", role: "PROFESSEUR" },
      token: "fake-jwt-token-prof-222"
    },
    {
      email: "surv221@gmail.com",
      password: "ecole221",
      user: { id: "usr-surv-01", nom: "Sene", prenom: "Ousmane", email: "surv221@gmail.com", role: "SECRETAIRE" },
      token: "fake-jwt-token-surv-221"
    },
    {
      email: "surv222@gmail.com",
      password: "ecole221",
      user: { id: "usr-surv-02", nom: "Ndiaye", prenom: "Awa", email: "surv222@gmail.com", role: "SECRETAIRE" },
      token: "fake-jwt-token-surv-222"
    },
    {
      email: "vigile221@gmail.com",
      password: "ecole221",
      user: { id: "usr-vigil-01", nom: "Diallo", prenom: "Aboulaye", email: "vigile221@gmail.com", role: "VIGIL" },
      token: "fake-jwt-token-vigil-221"
    }
  ];
  const matched = simulatedUsers.find(
    (u) => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password
  );
  if (matched) {
    res.json({
      user: matched.user,
      token: matched.token
    });
  } else {
    res.status(401).json({ error: "Identifiants invalides" });
  }
});

// backend/routes/vigil.ts
import { Router as Router10 } from "express";
var vigilRouter = Router10();
var lastScanResult = null;
vigilRouter.get("/vigil/profile", (req, res) => {
  res.json({
    id: "usr-vigil-01",
    nom: "Diallo",
    prenom: "Aboulaye",
    badgeId: "VIGIL-001",
    equipe: "\xC9quipe A",
    derniereConnexion: "Aujourd'hui, 08:00",
    statut: "Op\xE9rationnel"
  });
});
vigilRouter.post("/vigil/scan", (req, res) => {
  const { badgeId } = req.body;
  if (!badgeId) {
    res.status(400).json({ error: "badgeId est requis" });
    return;
  }
  const db = readDb();
  const students = db.students || [];
  const promotions = db.promotions || [];
  const normBadge = String(badgeId).toLowerCase().trim();
  const matchedStudent = students.find((s) => {
    const normMatricule = s.matricule.toLowerCase().trim();
    const normId = s.id.toLowerCase().trim();
    const normName = s.name.toLowerCase().replace(/\s+/g, "-").trim();
    return normBadge.includes(normMatricule) || normBadge.includes(normId) || normBadge.includes(normName) || normMatricule.includes(normBadge);
  });
  if (!matchedStudent) {
    lastScanResult = {
      badgeOwner: "Inconnu",
      studentId: badgeId,
      statut: "Refus\xE9",
      message: "Code QR non reconnu par l'\xC9cole 221",
      assiduite: "0%",
      statutFrais: "Inconnu",
      zone: "Portail Entr\xE9e",
      time: (/* @__PURE__ */ new Date()).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    };
    res.json(lastScanResult);
    return;
  }
  const promotion = promotions.find((p) => p.id === matchedStudent.promotion_id);
  const promoName = promotion ? promotion.name : "\xC9cole 221";
  const pastAttendances = (db.attendances || []).filter((a) => a.student_id === matchedStudent.id);
  const nextType = pastAttendances.length % 2 === 0 ? "arriv\xE9e" : "d\xE9part";
  const isLatePayment = matchedStudent.statutFrais === "Paiement en retard";
  const newAttendance = {
    id: "att-" + Date.now(),
    student_id: matchedStudent.id,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    type: nextType,
    method: "QR Code Scan",
    status: isLatePayment ? "Refus\xE9" : "Valid\xE9 d'office",
    salle: "Portail Principal",
    location: "Dakar Campus - Coordonn\xE9es GPS: 14.6937, -17.4441"
  };
  if (!db.attendances) db.attendances = [];
  db.attendances.unshift(newAttendance);
  writeDb(db);
  lastScanResult = {
    badgeOwner: matchedStudent.name,
    studentId: matchedStudent.matricule,
    statut: isLatePayment ? "Refus\xE9" : "Autoris\xE9",
    message: isLatePayment ? "Acc\xE8s refus\xE9 - Scolarit\xE9 non r\xE9gl\xE9e" : `Acc\xE8s autoris\xE9 - Promotion ${promoName} (${nextType})`,
    assiduite: `${Math.round(matchedStudent.average * 6)}% d'assiduit\xE9`,
    statutFrais: isLatePayment ? "Paiement en retard" : "Scolarit\xE9 \xE0 jour",
    zone: "Portail Entr\xE9e",
    time: (/* @__PURE__ */ new Date()).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
  };
  res.json(lastScanResult);
});
vigilRouter.get("/vigil/last-scan", (req, res) => {
  res.json(lastScanResult || {
    badgeOwner: "Moussa Gueye",
    studentId: "221-M382",
    statut: "Autoris\xE9",
    message: "Acc\xE8s autoris\xE9 - Promotion 221-GL",
    assiduite: "94% d'assiduit\xE9",
    statutFrais: "Scolarit\xE9 \xE0 jour",
    zone: "Portail Entr\xE9e",
    time: "Dernier scan"
  });
});
vigilRouter.get("/vigil/check-ins", (req, res) => {
  const db = readDb();
  const attendances = db.attendances || [];
  const students = db.students || [];
  const checkIns = attendances.map((a) => {
    const s = students.find((st) => st.id === a.student_id);
    const dateObj = new Date(a.timestamp);
    const today = /* @__PURE__ */ new Date();
    const isToday = dateObj.toDateString() === today.toDateString();
    return {
      id: a.id,
      name: s ? s.name : "Inconnu",
      studentId: s ? s.matricule : a.student_id || "N/A",
      statut: a.status === "Refus\xE9" ? "Refus\xE9" : "Autoris\xE9",
      time: dateObj.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      date: isToday ? "Aujourd'hui" : dateObj.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
      type: a.method || "Scanner",
      avatar: null
    };
  });
  res.json(checkIns);
});

// backend/routes/academic.ts
import { Router as Router11 } from "express";
var academicRouter = Router11();
academicRouter.get("/courses", (req, res) => {
  const db = readDb();
  res.json(db.courses || []);
});
academicRouter.get("/homeworks", (req, res) => {
  const db = readDb();
  res.json(db.homeworks || []);
});
academicRouter.post("/homeworks/:id/start", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const homeworks2 = db.homeworks || [];
  const found = homeworks2.find((h) => h.id === id);
  if (found) {
    found.statut = "en_cours";
    found.progress = found.progress || 0;
    writeDb(db);
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "Devoir introuvable" });
  }
});
academicRouter.post("/homeworks/:id/progress", (req, res) => {
  const { id } = req.params;
  const { addedProgress } = req.body;
  const db = readDb();
  const homeworks2 = db.homeworks || [];
  const found = homeworks2.find((h) => h.id === id);
  if (found) {
    found.progress = Math.min(100, (found.progress || 0) + (addedProgress || 0));
    if (found.progress >= 100) {
      found.statut = "soumis";
    }
    writeDb(db);
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "Devoir introuvable" });
  }
});
academicRouter.post("/homeworks/:id/submit", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const homeworks2 = db.homeworks || [];
  const found = homeworks2.find((h) => h.id === id);
  if (found) {
    found.statut = "soumis";
    found.progress = 100;
    found.submittedFiles = found.submittedFiles || [];
    found.submittedFiles.push("devoir_soumission_" + Date.now() + ".pdf");
    writeDb(db);
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "Devoir introuvable" });
  }
});
academicRouter.get("/grades", (req, res) => {
  const db = readDb();
  res.json(db.grades || []);
});
academicRouter.post("/grades/:id/review", (req, res) => {
  const { id } = req.params;
  res.json({ success: true, message: `Demande de r\xE9vision soumise pour la note ${id}` });
});
academicRouter.get("/schedule", (req, res) => {
  const db = readDb();
  res.json(db.sessions || []);
});

// backend/routes/professorCourses.ts
import { Router as Router12 } from "express";
var professorCoursesRouter = Router12();
var modules = [
  { id: "mod-1", courseId: "course-4", title: "Module 1 : Cryptographie Sym\xE9trique", description: "AES, DES, etc." },
  { id: "mod-2", courseId: "course-4", title: "Module 2 : S\xE9curit\xE9 R\xE9seau", description: "TLS, SSL, etc." },
  { id: "mod-4", courseId: "course-1", title: "Module 1 : Analyse de Complexit\xE9", description: "Grand O" }
];
var lessons = [
  { id: "les-1", courseId: "course-4", moduleId: "mod-1", title: "Chapitre 1 : Introduction", description: "Bases.", dateStr: "Publi\xE9", attachmentName: "Cours.pdf" }
];
var reminders = [
  { id: "rem-1", courseId: "course-1", content: "Projet final programmation dynamique \xE0 soumettre.", dateStr: "Aujourd'hui", isUrgent: true }
];
var quizzes = [
  { id: "quiz-1", moduleId: "mod-1", title: "Quiz 1 : AES", description: "AES rounds", questions: [] }
];
var studentsEnrolled = [
  { id: "stud-1", name: "Assane Diop", matricule: "221-M382", progress: 85, attendanceRate: 95 },
  { id: "stud-2", name: "Fatou Sow", matricule: "221-M383", progress: 90, attendanceRate: 98 }
];
var studentGrades = [
  { studentId: "stud-1", studentName: "Assane Diop", matricule: "221-M382", cc: 15, examen: 16 },
  { studentId: "stud-2", studentName: "Fatou Sow", matricule: "221-M383", cc: 17, examen: 18 }
];
professorCoursesRouter.get("/professor/courses", (req, res) => {
  res.json([
    { id: "course-4", titre: "S\xE9curit\xE9 des SI", coefficient: 4, progress: 10, unites: ["Crypto"], prochainCours: "Mardi \xE0 13h00", salle: "Amphi B", classe: "M1 GL" },
    { id: "course-1", titre: "Algorithmique Avanc\xE9e", coefficient: 5, progress: 80, unites: ["Graphes"], prochainCours: "Lundi \xE0 08h00", salle: "Amphi A", classe: "M1 GL" }
  ]);
});
professorCoursesRouter.get("/professor/courses/:courseId/students", (req, res) => {
  res.json(studentsEnrolled);
});
professorCoursesRouter.get("/professor/courses/:courseId/grades", (req, res) => {
  res.json(studentGrades);
});
professorCoursesRouter.post("/professor/courses/:courseId/grades/:studentId", (req, res) => {
  const { studentId } = req.params;
  const { cc, examen } = req.body;
  const found = studentGrades.find((g) => g.studentId === studentId);
  if (found) {
    found.cc = Number(cc);
    found.examen = Number(examen);
    res.json(found);
  } else {
    res.status(404).json({ error: "\xC9tudiant introuvable" });
  }
});
professorCoursesRouter.get("/professor/courses/:courseId/reminders", (req, res) => {
  res.json(reminders.filter((r) => r.courseId === req.params.courseId));
});
professorCoursesRouter.post("/professor/courses/:courseId/reminders", (req, res) => {
  const { content, isUrgent } = req.body;
  const newReminder = { id: "rem-" + Date.now(), courseId: req.params.courseId, content, dateStr: "Aujourd'hui", isUrgent: !!isUrgent };
  reminders.push(newReminder);
  res.json(newReminder);
});
professorCoursesRouter.get("/professor/courses/:courseId/lessons", (req, res) => {
  res.json(lessons.filter((l) => l.courseId === req.params.courseId));
});
professorCoursesRouter.post("/professor/courses/:courseId/lessons", (req, res) => {
  const { title, description, attachmentName, attachmentUrl, moduleId } = req.body;
  const newLesson = { id: "les-" + Date.now(), courseId: req.params.courseId, moduleId, title, description, dateStr: "Publi\xE9", attachmentName };
  lessons.push(newLesson);
  res.json(newLesson);
});
professorCoursesRouter.get("/professor/courses/:courseId/modules", (req, res) => {
  res.json(modules.filter((m) => m.courseId === req.params.courseId));
});
professorCoursesRouter.post("/professor/courses/:courseId/modules", (req, res) => {
  const { title, description } = req.body;
  const newModule = { id: "mod-" + Date.now(), courseId: req.params.courseId, title, description };
  modules.push(newModule);
  res.json(newModule);
});
professorCoursesRouter.get("/professor/courses/:courseId/quizzes", (req, res) => {
  res.json(quizzes);
});
professorCoursesRouter.post("/professor/modules/:moduleId/quizzes", (req, res) => {
  const { title, description, questions } = req.body;
  const newQuiz = { id: "quiz-" + Date.now(), moduleId: req.params.moduleId, title, description, questions: questions || [] };
  quizzes.push(newQuiz);
  res.json(newQuiz);
});

// backend/routes/professorSchedule.ts
import { Router as Router13 } from "express";
var professorScheduleRouter = Router13();
var homeworks = [
  { id: "hw-1", courseId: "course-1", titre: "Projet Dynamique", desc: "Optimisation de sac \xE0 dos", prio: "haute", deadlineStr: "Lundi" },
  { id: "hw-2", courseId: "course-4", titre: "Analyse AES", desc: "Rapport sur AES-256", prio: "normale", deadlineStr: "Mardi" }
];
var schedule = [
  { id: "sess-1", nom: "S\xE9curit\xE9 des SI", jour: "MAR", jourComplet: "MARDI", dateStr: "24 Oct", heureDebut: "13:00", heureFin: "16:00", heureStr: "13:00 - 16:00", type: "CM", salle: "Amphi B", professeur: "Prof. S. Diop", description: "Cryptographie avanc\xE9e", status: "a_venir" },
  { id: "sess-2", nom: "Algorithmique Avanc\xE9e", jour: "LUN", jourComplet: "LUNDI", dateStr: "23 Oct", heureDebut: "08:00", heureFin: "10:00", heureStr: "08:00 - 10:00", type: "CM", salle: "Amphi A", professeur: "Dr. Aly Diatta", description: "Programmation dynamique", status: "a_venir" },
  { id: "sess-wed-1", nom: "TD Algorithmique Avanc\xE9e", jour: "MER", jourComplet: "MERCREDI", dateStr: "25 Oct", heureDebut: "12:00", heureFin: "14:00", heureStr: "12:00 - 14:00", type: "TD", salle: "Labo 5", professeur: "Dr. Aly Diatta", description: "S\xE9ance pratique d'exercices sur la complexit\xE9 et les tris.", status: "a_venir" },
  { id: "sess-wed-2", nom: "S\xE9curit\xE9 des Syst\xE8mes d'Information", jour: "MER", jourComplet: "MERCREDI", dateStr: "25 Oct", heureDebut: "17:00", heureFin: "20:00", heureStr: "17:00 - 20:00", type: "CM", salle: "Amphi B", professeur: "Dr. Aly Diatta", description: "Cryptographie avanc\xE9e, mod\xE9lisation de menaces et protocoles de communication s\xE9curis\xE9s.", status: "a_venir" }
];
professorScheduleRouter.get("/professor/schedule", (req, res) => {
  res.json(schedule);
});
professorScheduleRouter.post("/professor/schedule/:sessionId/cancel", (req, res) => {
  const { sessionId } = req.params;
  const { reason } = req.body;
  const found = schedule.find((s) => s.id === sessionId);
  if (found) {
    found.status = "termine";
    found.cancellationReason = reason;
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "Session introuvable" });
  }
});
professorScheduleRouter.post("/professor/schedule/:sessionId/reschedule", (req, res) => {
  const { sessionId } = req.params;
  const { day, time, room } = req.body;
  const found = schedule.find((s) => s.id === sessionId);
  if (found) {
    found.jour = String(day).slice(0, 3).toUpperCase();
    found.jourComplet = String(day).toUpperCase();
    found.heureStr = time;
    found.salle = room;
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "Session introuvable" });
  }
});
professorScheduleRouter.get("/professor/courses/:courseId/homeworks", (req, res) => {
  res.json(homeworks.filter((h) => h.courseId === req.params.courseId));
});
professorScheduleRouter.post("/professor/courses/:courseId/homeworks", (req, res) => {
  const { titre, desc, prio, deadlineStr } = req.body;
  const newHomework = {
    id: "hw-" + Date.now(),
    courseId: req.params.courseId,
    titre,
    desc,
    prio: prio || "normale",
    deadlineStr: deadlineStr || "Dans 1 semaine"
  };
  homeworks.push(newHomework);
  res.json(newHomework);
});
professorScheduleRouter.get("/vigil/check-ins", (req, res) => {
  res.json([
    { id: "chk-1", studentName: "Assane Diop", matricule: "221-M382", status: "Valid\xE9", timestamp: "Aujourd'hui, 08:02" },
    { id: "chk-2", studentName: "Fatou Sow", matricule: "221-M383", status: "Valid\xE9", timestamp: "Aujourd'hui, 08:05" }
  ]);
});

// backend/routes/admin.ts
import { Router as Router14 } from "express";
var adminRouter = Router14();
adminRouter.get("/admin/stats", (req, res) => {
  const db = readDb();
  const studentsCount = db.students?.length || 0;
  const professorsCount = db.professors?.length || 0;
  const coursesCount = db.courses?.length || 0;
  const classesCount = db.promotions?.length || 0;
  res.json({
    studentsCount,
    professorsCount,
    coursesCount,
    classesCount,
    presentProfessors: "18 / 20",
    salleOccupation: "85%"
  });
});
adminRouter.get("/admin/users", (req, res) => {
  const db = readDb();
  res.json({
    students: db.students || [],
    professors: db.professors || [],
    promotions: db.promotions || []
  });
});
adminRouter.post("/admin/students", (req, res) => {
  const { name, matricule, promotion_id } = req.body;
  if (!name || !matricule) {
    res.status(400).json({ error: "Le nom et le matricule sont requis" });
    return;
  }
  const db = readDb();
  db.students = db.students || [];
  const newStudent = { id: `usr-etudiant-${Date.now()}`, name, matricule, promotion_id: promotion_id || "p-1", average: 14, gpa: 3.2, mood: "Motiv\xE9" };
  db.students.push(newStudent);
  writeDb(db);
  res.status(201).json(newStudent);
});
adminRouter.delete("/admin/students/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.students = (db.students || []).filter((s) => s.id !== id);
  writeDb(db);
  res.json({ success: true });
});
adminRouter.post("/admin/students/:id/payment", (req, res) => {
  const { id } = req.params;
  const { statutFrais } = req.body;
  const db = readDb();
  const students = db.students || [];
  const found = students.find((s) => s.id === id);
  if (found) {
    found.statutFrais = statutFrais;
    db.students = students;
    writeDb(db);
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "\xC9tudiant introuvable" });
  }
});
adminRouter.post("/admin/professors", (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    res.status(400).json({ error: "Le nom et l'email sont requis" });
    return;
  }
  const db = readDb();
  db.professors = db.professors || [];
  const newProf = { id: `prof-${Date.now()}`, name, email };
  db.professors.push(newProf);
  writeDb(db);
  res.status(201).json(newProf);
});
adminRouter.delete("/admin/professors/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  db.professors = (db.professors || []).filter((p) => p.id !== id);
  writeDb(db);
  res.json({ success: true });
});
adminRouter.get("/admin/schedule", (req, res) => {
  const db = readDb();
  res.json(db.sessions || []);
});
adminRouter.post("/admin/schedule/:id/reschedule", (req, res) => {
  const { id } = req.params;
  const { jourComplet, heureStr, salle } = req.body;
  const db = readDb();
  const sessions = db.sessions || [];
  const found = sessions.find((s) => s.id === id);
  if (found) {
    if (jourComplet) {
      found.jourComplet = jourComplet.toUpperCase();
      found.jour = jourComplet.substring(0, 3).toUpperCase();
    }
    if (heureStr) found.heureStr = heureStr;
    if (salle) found.salle = salle;
    db.sessions = sessions;
    writeDb(db);
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "S\xE9ance introuvable" });
  }
});
adminRouter.post("/admin/promotions", (req, res) => {
  const { name, filiere, faculte } = req.body;
  if (!name || !filiere) {
    res.status(400).json({ error: "Le nom de classe et la fili\xE8re sont requis" });
    return;
  }
  const db = readDb();
  db.promotions = db.promotions || [];
  const newPromo = {
    id: `p-${Date.now()}`,
    name,
    filiere,
    faculte: faculte || "Sciences & Technologies"
  };
  db.promotions.push(newPromo);
  writeDb(db);
  res.status(201).json(newPromo);
});
adminRouter.post("/admin/courses", (req, res) => {
  const { titre, coefficient, professeur_id, promotion_id, prochain_cours } = req.body;
  if (!titre || !promotion_id) {
    res.status(400).json({ error: "Le titre et la promotion sont requis" });
    return;
  }
  const db = readDb();
  db.courses = db.courses || [];
  const newCourse = {
    id: `c-${Date.now()}`,
    titre,
    coefficient: Number(coefficient) || 3,
    progress: 0,
    unites: ["Chapitre 1: Introduction"],
    professeur_id: professeur_id || "",
    promotion_id,
    prochain_cours: prochain_cours || "\xC0 d\xE9finir"
  };
  db.courses.push(newCourse);
  writeDb(db);
  res.status(201).json(newCourse);
});
adminRouter.post("/admin/students/bulk", (req, res) => {
  const { students } = req.body;
  if (!students || !Array.isArray(students)) {
    res.status(400).json({ error: "Liste d'\xE9tudiants invalide" });
    return;
  }
  const db = readDb();
  db.students = db.students || [];
  const imported = [];
  students.forEach((s) => {
    if (!s.name) return;
    const newStud = {
      id: `usr-etudiant-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: s.name,
      matricule: s.matricule || `221-M${Math.floor(100 + Math.random() * 900)}`,
      promotion_id: s.promotion_id || "p-1",
      average: s.average ? Number(s.average) : 12,
      gpa: s.gpa ? Number(s.gpa) : 2.5,
      mood: s.mood || "Nouveau",
      statutFrais: s.statutFrais || "R\xE9gler",
      observations: s.observations || []
    };
    db.students.push(newStud);
    imported.push(newStud);
  });
  writeDb(db);
  res.status(201).json({ success: true, count: imported.length, imported });
});
adminRouter.post("/admin/students/:id/observations", (req, res) => {
  const { id } = req.params;
  const { text, type, auteur } = req.body;
  if (!text) {
    res.status(400).json({ error: "Le texte de l'observation est requis" });
    return;
  }
  const db = readDb();
  db.students = db.students || [];
  const found = db.students.find((s) => s.id === id);
  if (found) {
    found.observations = found.observations || [];
    found.observations.push({
      id: `obs-${Date.now()}`,
      text,
      type: type || "G\xE9n\xE9ral",
      date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      auteur: auteur || "Administrateur"
    });
    writeDb(db);
    res.json({ success: true, item: found });
  } else {
    res.status(404).json({ error: "\xC9tudiant introuvable" });
  }
});
adminRouter.get("/admin/personnel", (req, res) => {
  const db = readDb();
  const professors = db.professors || [];
  const staff = db.staff || [
    { id: "staff-1", name: "Malick Sow", email: "malick.sow@ecole221.sn", role: "Scolarit\xE9", telephone: "77 123 45 67" },
    { id: "staff-2", name: "Fatoumata Ba", email: "fatou.ba@ecole221.sn", role: "Administrateur", telephone: "78 456 12 34" },
    { id: "staff-3", name: "Ousmane Fall", email: "vigile221@gmail.com", role: "Vigile", telephone: "70 987 65 43" }
  ];
  res.json({ professors, staff });
});
adminRouter.post("/admin/personnel", (req, res) => {
  const { name, email, role, telephone } = req.body;
  if (!name || !email || !role) {
    res.status(400).json({ error: "Le nom, l'email et le r\xF4le sont requis" });
    return;
  }
  const db = readDb();
  if (role === "Professeur") {
    db.professors = db.professors || [];
    const newProf = { id: `prof-${Date.now()}`, name, email };
    db.professors.push(newProf);
    writeDb(db);
    res.status(201).json(newProf);
  } else {
    db.staff = db.staff || [];
    const newStaff = { id: `staff-${Date.now()}`, name, email, role, telephone: telephone || "Non renseign\xE9" };
    db.staff.push(newStaff);
    writeDb(db);
    res.status(201).json(newStaff);
  }
});
adminRouter.delete("/admin/personnel/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  if (id.startsWith("prof-")) {
    db.professors = (db.professors || []).filter((p) => p.id !== id);
  } else {
    db.staff = (db.staff || []).filter((s) => s.id !== id);
  }
  writeDb(db);
  res.json({ success: true });
});

// backend/routes/candidatures.ts
import { Router as Router15 } from "express";
var candidaturesRouter = Router15();
candidaturesRouter.get("/candidatures/settings", (req, res) => {
  const db = readDb();
  const settings = db.candidatureSettings || {
    ouvert: true,
    dateOuverture: "2026-06-01",
    dateFermeture: "2026-09-30",
    messageAvis: "La campagne d'inscription officielle pour l'ann\xE9e universitaire 2026/2027 est active."
  };
  res.json(settings);
});
candidaturesRouter.post("/admin/candidatures/settings", (req, res) => {
  const { ouvert, dateOuverture, dateFermeture, messageAvis } = req.body;
  const db = readDb();
  db.candidatureSettings = {
    ouvert: ouvert === void 0 ? true : !!ouvert,
    dateOuverture: dateOuverture || "2026-06-01",
    dateFermeture: dateFermeture || "2026-09-30",
    messageAvis: messageAvis || ""
  };
  writeDb(db);
  res.json({ success: true, settings: db.candidatureSettings });
});
candidaturesRouter.post("/candidatures", (req, res) => {
  const {
    nomComplet,
    email,
    telephone,
    typeDepot,
    promotionNom,
    motivation,
    numeroCni,
    dernierEtablissement,
    dernierDiplome,
    nomFichierCni,
    nomFichierBulletin,
    nomFichierDiplome
  } = req.body;
  if (!nomComplet || !email || !telephone || !typeDepot || !promotionNom) {
    res.status(400).json({ error: "Tous les champs requis doivent \xEAtre remplis." });
    return;
  }
  const db = readDb();
  const settings = db.candidatureSettings || {
    ouvert: true,
    dateOuverture: "2026-06-01",
    dateFermeture: "2026-09-30",
    messageAvis: ""
  };
  if (!settings.ouvert) {
    res.status(400).json({ error: "Le d\xE9p\xF4t de candidatures est actuellement ferm\xE9 par l'administration." });
    return;
  }
  const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  if (settings.dateOuverture && todayStr < settings.dateOuverture) {
    res.status(400).json({ error: `Le d\xE9p\xF4t de candidatures n'a pas encore d\xE9but\xE9 (Ouverture pr\xE9vue le ${settings.dateOuverture}).` });
    return;
  }
  if (settings.dateFermeture && todayStr > settings.dateFermeture) {
    res.status(400).json({ error: `Le d\xE9lai de d\xE9p\xF4t de candidatures est d\xE9pass\xE9 (Cl\xF4ture le ${settings.dateFermeture}).` });
    return;
  }
  const candidatures = db.candidatures || [];
  const newCandidature = {
    id: `cand-${Date.now()}`,
    nomComplet,
    email,
    telephone,
    typeDepot,
    // 'En ligne' or 'Présentiel'
    promotionNom,
    motivation: motivation || "",
    numeroCni: numeroCni || "N/A",
    dernierEtablissement: dernierEtablissement || "N/A",
    dernierDiplome: dernierDiplome || "N/A",
    nomFichierCni: nomFichierCni || "Non fourni",
    nomFichierBulletin: nomFichierBulletin || "Non fourni",
    nomFichierDiplome: nomFichierDiplome || "Non fourni",
    statut: "En attente",
    // 'En attente', 'Accepté', 'Refusé'
    dateSoumission: (/* @__PURE__ */ new Date()).toISOString()
  };
  candidatures.push(newCandidature);
  db.candidatures = candidatures;
  writeDb(db);
  res.status(201).json({ success: true, item: newCandidature });
});
candidaturesRouter.get("/admin/candidatures", (req, res) => {
  const db = readDb();
  const candidatures = db.candidatures || [];
  res.json(candidatures);
});
candidaturesRouter.post("/admin/candidatures/:id/status", (req, res) => {
  const { id } = req.params;
  const { statut } = req.body;
  if (!statut) {
    res.status(400).json({ error: "Le statut est requis." });
    return;
  }
  const db = readDb();
  const candidatures = db.candidatures || [];
  const found = candidatures.find((c) => c.id === id);
  if (!found) {
    res.status(404).json({ error: "Candidature introuvable." });
    return;
  }
  found.statut = statut;
  db.candidatures = candidatures;
  if (statut === "Accept\xE9") {
    db.students = db.students || [];
    const studentExists = db.students.some((s) => s.email === found.email || s.name === found.nomComplet);
    if (!studentExists) {
      const randNum = Math.floor(100 + Math.random() * 900);
      const matricule = `221-C${randNum}`;
      const promo = (db.promotions || []).find((p) => p.name.toLowerCase().includes(found.promotionNom.toLowerCase())) || { id: "p-1" };
      const newStudent = {
        id: `usr-etudiant-cand-${Date.now()}`,
        name: found.nomComplet,
        matricule,
        promotion_id: promo.id,
        average: 12,
        gpa: 2.8,
        mood: "Nouveau",
        statutFrais: "Scolarit\xE9 \xE0 jour",
        email: found.email
      };
      db.students.push(newStudent);
    }
  }
  writeDb(db);
  res.json({ success: true, item: found });
});

// api/index.ts
var app = express();
app.use(cors());
app.use(express.json());
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", runtime: "vercel-ts" });
});
app.use("/api", authRouter);
app.use("/api", vigilRouter);
app.use("/api", academicRouter);
app.use("/api/student", academicRouter);
app.use("/api", professorCoursesRouter);
app.use("/api", professorScheduleRouter);
app.use("/api", adminRouter);
app.use("/api", candidaturesRouter);
app.use("/api/student", studentRouter);
var index_default = app;
export {
  index_default as default
};
