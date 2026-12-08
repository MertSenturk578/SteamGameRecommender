import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import steamApiHandler from "./api/steam.js";
import sendCodeHandler from "./api/send-code.js";

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function createMockRes(res) {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      res.statusCode = this.statusCode;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(payload));
    }
  };
}

function localApiPlugin() {
  return {
    name: "local-vercel-api",
    configureServer(server) {
      server.middlewares.use("/api/steam", async (req, res, next) => {
        try {
          const url = new URL(req.url, "http://localhost");
          const query = Object.fromEntries(url.searchParams.entries());
          await steamApiHandler({ method: req.method, query }, createMockRes(res));
        } catch (err) {
          next(err);
        }
      });

      server.middlewares.use("/api/send-code", async (req, res, next) => {
        try {
          const body = await readJsonBody(req);
          await sendCodeHandler({ method: req.method, body }, createMockRes(res));
        } catch (err) {
          next(err);
        }
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (env.STEAM_API_KEY && !process.env.STEAM_API_KEY) {
    process.env.STEAM_API_KEY = env.STEAM_API_KEY;
  }
  if (env.RESEND_API_KEY && !process.env.RESEND_API_KEY) {
    process.env.RESEND_API_KEY = env.RESEND_API_KEY;
  }

  return {
    plugins: [react(), tailwindcss(), localApiPlugin()]
  };
});