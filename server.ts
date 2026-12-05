import express from "express";
import path from "path";
import fs from "fs";
import { scryptSync, timingSafeEqual } from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { INITIAL_ARTICLES } from "./src/data/initialArticles";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

function escapeHtml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function verifyScryptPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) {
    return false;
  }

  try {
    const expected = Buffer.from(hash, "hex");
    if (expected.length === 0) {
      return false;
    }
    const actual = scryptSync(password, salt, expected.length);
    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function getArticleMetaForRequest(req: express.Request) {
  const pathname = req.path;
  const match = pathname.match(/^\/(?:article|blog)\/([^/?#]+)/i);
  const articleId = match ? decodeURIComponent(match[1]) : (req.query.article as string || req.query.id as string);
  
  if (articleId) {
    const clean = articleId.trim().toLowerCase();
    const article = INITIAL_ARTICLES.find(
      (a) => a.id.toLowerCase() === clean || 
             (a.slug && a.slug.toLowerCase() === clean) ||
             a.id.replace(/^art-/, '') === clean.replace(/^art-/, '')
    );
    if (article) {
      const host = req.get("x-forwarded-host") || req.get("host") || "kuymase.com";
      const proto = req.get("x-forwarded-proto") || "https";
      const origin = `${proto}://${host}`;
      const url = `${origin}/article/${article.id}`;
      const title = article.title_id || article.title;
      const desc = article.summary_id || article.subtitle_id || article.subtitle || article.summary || "Platform publikasi modern untuk berbagi pengetahuan, teknologi, seni desain, dan gagasan inspiratif.";
      let image = article.coverImage;
      if (!image || (!image.startsWith("http://") && !image.startsWith("https://"))) {
        image = "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1600&h=840&q=85";
      }

      return {
        title: `${title} — KuyMase.com`,
        rawTitle: title,
        description: desc,
        image,
        url
      };
    }
  }
  return null;
}

function injectMetaIntoHtml(html: string, meta: { title: string; rawTitle: string; description: string; image: string; url: string }) {
  let modified = html;
  modified = modified.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  modified = modified.replace(/<meta\s+property=["']og:title["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(meta.rawTitle)}" />`);
  modified = modified.replace(/<meta\s+property=["']og:description["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(meta.description)}" />`);
  modified = modified.replace(/<meta\s+property=["']og:image["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:image" content="${escapeHtml(meta.image)}" />`);
  modified = modified.replace(/<meta\s+property=["']og:url["']\s+content=["'].*?["']\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(meta.url)}" />`);
  modified = modified.replace(/<meta\s+name=["']twitter:title["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(meta.rawTitle)}" />`);
  modified = modified.replace(/<meta\s+name=["']twitter:description["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`);
  modified = modified.replace(/<meta\s+name=["']twitter:image["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`);
  modified = modified.replace(/<meta\s+name=["']description["']\s+content=["'].*?["']\s*\/?>/i, `<meta name="description" content="${escapeHtml(meta.description)}" />`);
  return modified;
}

// Lazy Google Gen AI helper
let aiClient: GoogleGenAI | null = null;
function getAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Admin sign-in. Admin credentials are verified server-side; non-admin
// accounts continue to use the app's local-only reader session.
app.post("/api/auth/login", (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim();
  const adminPasswordHash = (process.env.ADMIN_PASSWORD_HASH || "").trim();

  if (!adminEmail || !adminPasswordHash) {
    return res.status(503).json({ error: "Admin login is not configured." });
  }

  if (email.toLowerCase() !== adminEmail.toLowerCase()) {
    return res.json({ authenticated: false, accountType: "reader" });
  }

  if (!verifyScryptPassword(password, adminPasswordHash)) {
    return res.status(401).json({ error: "Invalid admin credentials." });
  }

  const localPart = adminEmail.split("@")[0] || "admin";
  const displayName =
    localPart
      .replace(/[._-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
      .slice(0, 50) || "Administrator";
  const handle =
    localPart.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "admin";

  return res.json({
    authenticated: true,
    accountType: "admin",
    profile: {
      email: adminEmail,
      name: displayName,
      handle,
      role: "Super Administrator",
      isVerified: true,
    },
  });
});

// AI Writing Assistant Endpoint
app.post("/api/ai/assist", async (req, res) => {
  try {
    const { action, title, content, customPrompt } = req.body;
    const ai = getAi();

    if (!ai) {
      // Fallback helpful mock simulation if no API key is set yet
      let fallbackText = "";
      if (action === "summarize") {
        fallbackText = `In this article, "${title || "Untitled"}", the author explores critical insights, key paradigms, and practical solutions designed to elevate understanding and execution in modern practice.`;
      } else if (action === "generate_titles") {
        fallbackText = JSON.stringify([
          `The Definitive Guide to ${title || "Modern Craft"}`,
          `Unlocking Flow: What We Learned from ${title || "Deep Work"}`,
          `5 Counter-Intuitive Truths About ${title || "Innovation"}`,
          `Why the Future of ${title || "Writing"} Belongs to Systems Thinkers`,
          `Mastering ${title || "the Craft"}: Practical Lessons from the Field`,
        ]);
      } else if (action === "key_takeaways") {
        fallbackText = `- Focus on high-leverage foundations before micro-optimizations.\n- Consistency and clear narrative outperform sporadic bursts.\n- Iterative feedback loops build lasting momentum and clarity.`;
      } else if (action === "generate_tags") {
        fallbackText = JSON.stringify(["Design", "Engineering", "Productivity", "Insights", "Future"]);
      } else if (action === "polish") {
        fallbackText = content ? content.trim() : "Refined text will appear here.";
      } else {
        fallbackText = "Continued exploration of the core ideas, providing actionable examples and deep context.";
      }
      return res.json({ result: fallbackText, isMock: true });
    }

    let systemInstruction = "You are a world-class editorial advisor and master writer for top-tier modern publications (like The Atlantic, Substack, Medium, and Hacker News). Provide clean, insightful, articulate, and compelling writing. Do not output conversational filler or preamble.";
    let prompt = "";

    switch (action) {
      case "summarize":
        prompt = `Write a crisp 2-sentence executive summary / TL;DR for this blog article.\nTitle: ${title}\nContent:\n${content.slice(0, 3000)}`;
        break;

      case "generate_titles":
        systemInstruction = "You are a master headline editor. Respond with a JSON array of 5 distinct, magnetic, non-clickbait title options (strings only).";
        prompt = `Generate 5 compelling, distinct blog titles for an article about:\nCurrent Title: ${title}\nDraft Content Excerpt:\n${content.slice(0, 2000)}`;
        break;

      case "generate_tags":
        systemInstruction = "Respond with a JSON array of 4-6 lowercase keyword tags for categorizing this blog article.";
        prompt = `Categorize this article with relevant tags.\nTitle: ${title}\nContent:\n${content.slice(0, 2000)}`;
        break;

      case "key_takeaways":
        prompt = `Extract 3 to 4 punchy, bulleted key takeaways (starting with - ) from this article draft:\nTitle: ${title}\nContent:\n${content.slice(0, 3000)}`;
        break;

      case "polish":
        prompt = `Improve the flow, elegance, clarity, and grammatical precision of the following draft without changing its core meaning. Return ONLY the polished markdown content:\n\n${content}`;
        break;

      case "continue":
        prompt = `Continue the following blog post seamlessly from where it left off, maintaining voice, depth, and tone. Write 2-3 engaging, substantive paragraphs in Markdown:\nTitle: ${title}\nContent so far:\n${content}`;
        break;

      case "custom":
        prompt = `Instruction: ${customPrompt}\nArticle Title: ${title}\nContent:\n${content}`;
        break;

      default:
        return res.status(400).json({ error: "Invalid action requested" });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        systemInstruction,
      },
    });

    const result = response.text || "";
    return res.json({ result, isMock: false });
  } catch (error: any) {
    console.error("AI Assist Error:", error);
    return res.status(500).json({ error: error?.message || "Failed to generate AI response" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    // Intercept article routes to inject dynamic Open Graph & Twitter meta tags in dev mode
    app.use(async (req, res, next) => {
      const isArticleRoute = req.path.startsWith("/article/") || req.path.startsWith("/blog/");
      if (isArticleRoute && req.method === "GET") {
        try {
          const meta = getArticleMetaForRequest(req);
          if (meta) {
            const indexPath = path.join(process.cwd(), "index.html");
            let template = fs.readFileSync(indexPath, "utf-8");
            template = await vite.transformIndexHtml(req.originalUrl, template);
            const finalHtml = injectMetaIntoHtml(template, meta);
            return res.status(200).set({ "Content-Type": "text/html" }).end(finalHtml);
          }
        } catch (e) {
          console.error("Vite meta injection error:", e);
        }
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");

    // Intercept article routes to inject dynamic Open Graph & Twitter meta tags in production
    app.get(["/article/*", "/blog/*"], (req, res, next) => {
      try {
        const meta = getArticleMetaForRequest(req);
        if (meta) {
          const indexPath = path.join(distPath, "index.html");
          if (fs.existsSync(indexPath)) {
            const template = fs.readFileSync(indexPath, "utf-8");
            const finalHtml = injectMetaIntoHtml(template, meta);
            return res.status(200).set({ "Content-Type": "text/html" }).end(finalHtml);
          }
        }
      } catch (e) {
        console.error("Prod meta injection error:", e);
      }
      next();
    });

    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
