import express from "express";
import path from "path";
import fs from "fs/promises";
import { loadEnvFile } from "node:process";
import { spawn } from "child_process";
import login from "./api/login.js";
import authMe from "./api/auth/me.js";
import { getCredentials, isAuthenticated } from "./lib/auth.js";
import { isProblemFilename } from "./lib/problemFilename.js";

const DATA_DIR = path.join(process.cwd(), "problems");

try {
  loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

if (process.argv.includes("--production")) process.env.NODE_ENV = "production";

async function formatPythonCode(code: string): Promise<string> {
  const trimmed = code.trim();
  if (!trimmed) return code;

  const commands: Array<[string, string[]]> = [
    ["python", ["-m", "black", "-q", "--stdin-filename", "solution.py", "-"]],
    ["py", ["-m", "black", "-q", "--stdin-filename", "solution.py", "-"]],
    ["black", ["-q", "--stdin-filename", "solution.py", "-"]],
  ];

  const errors: string[] = [];

  for (const [cmd, args] of commands) {
    try {
      const formatted = await new Promise<string>((resolve, reject) => {
        const proc = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
        let stdout = "";
        let stderr = "";
        proc.stdout.on("data", (chunk) => { stdout += chunk; });
        proc.stderr.on("data", (chunk) => { stderr += chunk; });
        proc.on("error", (err) => reject(err));
        proc.on("close", (exitCode) => {
          if (exitCode === 0) resolve(stdout);
          else reject(new Error(stderr.trim() || `${cmd} exited with code ${exitCode}`));
        });
        proc.stdin.write(code.endsWith("\n") ? code : `${code}\n`);
        proc.stdin.end();
      });
      return formatted;
    } catch (err: any) {
      errors.push(err?.message || String(err));
    }
  }

  const hint = errors.find((e) => /syntax|parse|invalid/i.test(e));
  if (hint) throw new Error(hint);
  throw new Error("Python formatter not found. Install Black: pip install black");
}

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function startServer() {
  await ensureDataDir();
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.all("/api/login", login);
  app.all("/api/auth/me", authMe);
  app.use(["/api/problems", "/api/format-python"], (req, res, next) => {
    if (!isAuthenticated(req)) return res.status(401).json({ error: "Authentication required" });
    next();
  });

  // API Routes
  app.get("/api/problems", async (req, res) => {
    try {
      const files = await fs.readdir(DATA_DIR);
      const problemsFiles = files.filter(f => f.endsWith('.txt'));
      
      const problems = [];
      for (const file of problemsFiles) {
        const content = await fs.readFile(path.join(DATA_DIR, file), "utf-8");
        problems.push({ filename: file, content });
      }
      res.json(problems);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Failed to read problems" });
    }
  });

  app.post("/api/problems/:filename", async (req, res) => {
    try {
      const filename = req.params.filename;
      if (!isProblemFilename(filename)) {
        return res.status(400).json({ error: "Must be a .txt filename without a path" });
      }
      const { content, renameTo } = req.body;
      if (typeof content !== "string") {
        return res.status(400).json({ error: "Content must be a string" });
      }

      if (renameTo !== undefined && !isProblemFilename(renameTo)) {
        return res.status(400).json({ error: "Must be a .txt filename without a path" });
      }
      const targetFilename = renameTo ?? filename;

      if (targetFilename !== filename) {
        const newPath = path.join(DATA_DIR, targetFilename);
        try {
          await fs.access(newPath);
          return res.status(409).json({ error: "A problem with that filename already exists" });
        } catch {
          // available
        }
      }

      await fs.writeFile(path.join(DATA_DIR, targetFilename), content, "utf-8");

      if (targetFilename !== filename) {
        try {
          await fs.unlink(path.join(DATA_DIR, filename));
        } catch {
          // old draft file may already be gone
        }
      }

      res.json({ success: true, filename: targetFilename });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Failed to write problem" });
    }
  });

  app.post("/api/format-python", async (req, res) => {
    try {
      const { code } = req.body;
      if (typeof code !== "string") {
        return res.status(400).json({ error: "Code must be a string" });
      }
      const formatted = await formatPythonCode(code);
      res.json({ formatted });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to format Python code" });
    }
  });

  app.delete("/api/problems/:filename", async (req, res) => {
      try {
        const filename = req.params.filename;
        if (!isProblemFilename(filename)) {
          return res.status(400).json({ error: "Must be a .txt filename without a path" });
        }
        await fs.unlink(path.join(DATA_DIR, filename));
        res.json({ success: true });
      } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Failed to delete problem" });
      }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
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

  const { username, password } = getCredentials();
  if (!username || !password) {
    console.warn("Login requires R_Username and R_Password. Set them in .env or in the server environment, then restart.");
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
