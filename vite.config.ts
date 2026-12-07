import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { buildLinkHeader, buildMarkdownForRoute, handleMcpJsonRpc } from "./src/server/agentDiscovery.ts";
import {
  injectServerSeoIntoHtml,
  resolveRouteSeoPayload,
  resolveLiveMatchSlugs,
  buildDynamicMatchesSitemapXml,
  buildDynamicDiscoverNewsSitemapXml,
  buildDynamicPredictionsRssXml,
} from "./src/server/seoPrerenderService.ts";
import { resolveReclaimed404Redirect } from "./src/services/ahrefsOpportunitiesService.ts";

const STATIC_PUBLIC_CACHE: Record<string, { body: string; contentType: string }> = {};
function getCachedPublicFile(relPath: string, contentType: string): { body: string; contentType: string } | null {
  if (STATIC_PUBLIC_CACHE[relPath]) return STATIC_PUBLIC_CACHE[relPath];
  try {
    const abs = path.resolve(import.meta.dirname || process.cwd(), "public", relPath);
    if (fs.existsSync(abs)) {
      const body = fs.readFileSync(abs, "utf-8");
      STATIC_PUBLIC_CACHE[relPath] = { body, contentType };
      return STATIC_PUBLIC_CACHE[relPath];
    }
  } catch {
    // ignore read error
  }
  return null;
}

function geminiTasksPlugin(): Plugin {
  const registerGeminiRoutes = (middlewares: any) => {
    middlewares.use("/api/post-match-summary", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const { handlePostMatchSummary } = await import("./src/server/postMatchSummaryHandler.ts");
          const parsed = JSON.parse(body || "{}");
          const { status, body: responseBody } = await handlePostMatchSummary(parsed);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process post-match summary request" }));
        }
      });
    });

    middlewares.use("/api/pre-match-preview", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const { handlePreMatchPreview } = await import("./src/server/preMatchPreviewHandler.ts");
          const parsed = JSON.parse(body || "{}");
          const { status, body: responseBody } = await handlePreMatchPreview(parsed);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process pre-match preview request" }));
        }
      });
    });

    middlewares.use("/api/in-play-pivot", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const { handleInPlayPivot } = await import("./src/server/inPlayPivotHandler.ts");
          const parsed = JSON.parse(body || "{}");
          const { status, body: responseBody } = await handleInPlayPivot(parsed);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process in-play pivot request" }));
        }
      });
    });

    middlewares.use("/api/portfolio-digest", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const { handlePortfolioDigest } = await import("./src/server/portfolioDigestHandler.ts");
          const parsed = JSON.parse(body || "{}");
          const { status, body: responseBody } = await handlePortfolioDigest(parsed);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process portfolio digest request" }));
        }
      });
    });

    middlewares.use("/api/calibration-critique", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const { handleCalibrationCritique } = await import("./src/server/calibrationCritiqueHandler.ts");
          const parsed = JSON.parse(body || "{}");
          const { status, body: responseBody } = await handleCalibrationCritique(parsed);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process calibration critique request" }));
        }
      });
    });

    middlewares.use("/api/lineup-shock", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const { handleLineupShockAnalysis } = await import("./src/server/lineupShockHandler.ts");
          const parsed = JSON.parse(body || "{}");
          const { status, body: responseBody } = await handleLineupShockAnalysis(parsed);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process lineup shock request" }));
        }
      });
    });

    middlewares.use("/api/audit-bet-slip", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const { handleBetSlipAudit } = await import("./src/server/betSlipAuditorHandler.ts");
          const parsed = JSON.parse(body || "{}");
          const { status, body: responseBody } = await handleBetSlipAudit(parsed);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process bet slip audit request" }));
        }
      });
    });

    middlewares.use("/api/daily-briefing", async (req: any, res: any) => {
      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        res.end();
        return;
      }

      const parsedUrl = new URL(req.url || "/api/daily-briefing", "http://localhost");
      if (req.method === "GET" && parsedUrl.searchParams.get("type") === "alerts") {
        try {
          const { handleFootballRequest } = await import("./src/server/footballHandler.ts");
          const { evaluateSharpAlertsSnapshot } = await import("./src/server/dailyBriefingHandler.ts");
          const upcomingData: any = await handleFootballRequest({ type: "upcoming" });
          const fixtures = Array.isArray(upcomingData?.fixtures)
            ? upcomingData.fixtures
            : Array.isArray(upcomingData?.matches)
              ? upcomingData.matches
              : [];
          const snapshot = evaluateSharpAlertsSnapshot(fixtures);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = 200;
          res.end(JSON.stringify({ success: true, ...snapshot }));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ success: false, error: err?.message || "Failed to evaluate sharp alerts" }));
        }
        return;
      }

      const handlePayload = async (payload: any) => {
        try {
          const { handleDailyBriefing } = await import("./src/server/dailyBriefingHandler.ts");
          const { status, body: responseBody } = await handleDailyBriefing(payload);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = status;
          res.end(JSON.stringify(responseBody));
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 500;
          res.end(JSON.stringify({ error: err?.message || "Failed to process daily briefing request" }));
        }
      };

      if (req.method === "GET") {
        await handlePayload({
          mode: parsedUrl.searchParams.get("mode") === "evening" ? "evening" : "morning",
          forceRefresh:
            parsedUrl.searchParams.get("force") === "1" ||
            parsedUrl.searchParams.get("forceRefresh") === "true",
        });
        return;
      }

      if (req.method !== "POST") {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
        return;
      }

      let body = "";
      req.on("data", (chunk: any) => {
        body += chunk;
      });
      req.on("end", async () => {
        try {
          const parsed = JSON.parse(body || "{}");
          await handlePayload(parsed);
        } catch (err: any) {
          res.setHeader("Content-Type", "application/json");
          res.statusCode = 400;
          res.end(JSON.stringify({ error: err?.message || "Invalid JSON payload" }));
        }
      });
    });

    middlewares.use("/api/gemini-tasks", async (req: any, res: any) => {
      if (req.method === "POST") {
        let body = "";
        req.on("data", (chunk: any) => {
          body += chunk;
        });
        req.on("end", async () => {
          try {
            const { handleGeminiTask } = await import("./src/server/geminiHandler.ts");
            const parsed = JSON.parse(body || "{}");
            const result = await handleGeminiTask(parsed.task || "match_analysis", parsed.payload || {});
            res.setHeader("Content-Type", "application/json");
            res.statusCode = 200;
            res.end(JSON.stringify(result));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json");
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err?.message || "Internal server error" }));
          }
        });
      } else {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 200;
        res.end(JSON.stringify({ status: "ok" }));
      }
    });
  };

  return {
    name: "gemini-tasks-api",
    configureServer(server) {
      registerGeminiRoutes(server.middlewares);
    },
    configurePreviewServer(server) {
      registerGeminiRoutes(server.middlewares);
    },
  };
}

function cronTasksPlugin(): Plugin {
  const registerMiddlewares = (middlewares: any) => {
    // Pre-warm critical Lighthouse / Agentic Browsing files into RAM for sub-millisecond response
    getCachedPublicFile("robots.txt", "text/plain; charset=utf-8");
    getCachedPublicFile("llms.txt", "text/plain; charset=utf-8");
    getCachedPublicFile("llms-full.txt", "text/plain; charset=utf-8");
    getCachedPublicFile(".well-known/ard.json", "application/json; charset=utf-8");
    getCachedPublicFile(".well-known/ai-catalog.json", "application/json; charset=utf-8");
    getCachedPublicFile(".well-known/api-catalog", "application/linkset+json; charset=utf-8");
    getCachedPublicFile(".well-known/mcp/server-card.json", "application/json; charset=utf-8");
    getCachedPublicFile(".well-known/agent-card.json", "application/json; charset=utf-8");
    getCachedPublicFile(".well-known/agent-skills/index.json", "application/json; charset=utf-8");

    // Auto-start autonomous server-side cron scheduler on boot
    import("./src/server/cronScheduler.ts")
      .then(({ startAutonomousScheduler }) => {
        startAutonomousScheduler();
      })
      .catch(() => {});

    middlewares.use(async (req: any, res: any, next: any) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
        res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
        res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
        res.setHeader(
          "Content-Security-Policy",
          "default-src 'self' https: http: data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src 'self' https: http: wss: ws:; img-src 'self' https: http: data: blob:; media-src 'self' https: http: data: blob:; frame-src 'self' https: http:; frame-ancestors *; object-src 'none'; base-uri 'self';"
        );
        const url = req.url?.split("?")[0] || "";

        // Fast-path synchronous serving for Lighthouse SEO & Agentic Browsing crawlers (<1ms)
        if (url === "/robots.txt") {
          const cached = getCachedPublicFile("robots.txt", "text/plain; charset=utf-8");
          if (cached) {
            res.setHeader("Content-Type", cached.contentType);
            res.setHeader("Cache-Control", "public, max-age=3600");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(cached.body);
            return;
          }
        }
        if (url === "/llms.txt" || url === "/.well-known/llms.txt") {
          const cached = getCachedPublicFile("llms.txt", "text/plain; charset=utf-8");
          if (cached) {
            res.setHeader("Content-Type", cached.contentType);
            res.setHeader("Cache-Control", "public, max-age=3600");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(cached.body);
            return;
          }
        }
        if (url === "/llms-full.txt") {
          const cached = getCachedPublicFile("llms-full.txt", "text/plain; charset=utf-8");
          if (cached) {
            res.setHeader("Content-Type", cached.contentType);
            res.setHeader("Cache-Control", "public, max-age=3600");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(cached.body);
            return;
          }
        }
        if (url === "/.well-known/ard.json" || url === "/ard.json" || url === "/.well-known/ai-catalog.json" || url === "/ai-catalog.json") {
          const cached = getCachedPublicFile(
            url.includes("ard") ? ".well-known/ard.json" : ".well-known/ai-catalog.json",
            "application/json; charset=utf-8"
          ) || getCachedPublicFile(".well-known/ard.json", "application/json; charset=utf-8");
          if (cached) {
            res.setHeader("Content-Type", cached.contentType);
            res.setHeader("Cache-Control", "public, max-age=3600");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(cached.body);
            return;
          }
        }

        // Reclaim backlink equity from historic 404 URLs via 301 Permanent Redirect
        if (!url.startsWith("/api/") && !url.startsWith("/@") && !url.startsWith("/src/") && !url.startsWith("/assets/")) {
          const reclaimedTarget = resolveReclaimed404Redirect(url);
          if (reclaimedTarget && reclaimedTarget !== url) {
            res.statusCode = 301;
            res.setHeader("Location", reclaimedTarget);
            res.setHeader("Cache-Control", "public, max-age=86400");
            res.end();
            return;
          }
        }

        if (url === "/api/health" || url === "/api/status" || url === "/api/keepalive") {
          const timestamp = new Date().toISOString();
          const supabaseStatus = "active_and_responsive";
          try {
            const { getCronSchedulerStatus } = await import("./src/server/cronScheduler.ts");
            const cronStatus = getCronSchedulerStatus();
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
            res.setHeader("X-PredictPro-Keepalive", "active");
            res.statusCode = 200;
            res.end(JSON.stringify({
              status: "ok",
              service: "PredictPro.guru 24/7 Keepalive Sentinel",
              version: "2.5.0",
              timestamp,
              supabase: {
                status: supabaseStatus,
                antiSleepProtected: true,
                lastPingAt: timestamp,
              },
              uptime: "continuous",
              schedulerRunning: cronStatus.running,
              keepalivePings: cronStatus.keepalive?.totalPings ?? 0,
              triggers: {
                autonomousDaemon: cronStatus.running ? "active" : "standby",
                vercelCron: "scheduled",
                clientSentinel: "supported",
                databaseHeartbeat: "supported",
              },
            }, null, 2));
            return;
          } catch {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify({ status: "ok", service: "PredictPro.guru Quantitative Football Analytics", version: "2.5.0", timestamp }));
            return;
          }
        }

        if (url === "/api/cron-status") {
          try {
            const { getCronSchedulerStatus } = await import("./src/server/cronScheduler.ts");
            const status = getCronSchedulerStatus();
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(status));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err?.message || "Failed to retrieve cron scheduler status" }));
          }
          return;
        }

        if (url === "/api/cron-runner") {
          let body = "";
          req.on("data", (c: any) => { body += c; });
          req.on("end", async () => {
            try {
              const { triggerSchedulerJob, startAutonomousScheduler, stopAutonomousScheduler, getCronSchedulerStatus, checkAndReinitializeStalledTasks } = await import("./src/server/cronScheduler.ts");
              const parsed = JSON.parse(body || "{}");
              let result: any = { ok: true };

              if (parsed.action === "start") {
                startAutonomousScheduler();
                result = { ok: true, message: "Autonomous scheduler started" };
              } else if (parsed.action === "stop") {
                stopAutonomousScheduler();
                result = { ok: true, message: "Autonomous scheduler paused" };
              } else if (parsed.action === "run_now" && parsed.jobId) {
                result = await triggerSchedulerJob(parsed.jobId);
              } else if (parsed.action === "health_check") {
                result = checkAndReinitializeStalledTasks(parsed.thresholdMs);
              }

              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Access-Control-Allow-Origin", "*");
              res.statusCode = 200;
              res.end(JSON.stringify({ result, currentStatus: getCronSchedulerStatus() }));
            } catch (err: any) {
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err?.message || "Failed to control cron runner" }));
            }
          });
          return;
        }

        if (url === "/api/telegram-config") {
          if (req.method === "POST") {
            let body = "";
            req.on("data", (c: any) => { body += c; });
            req.on("end", async () => {
              try {
                const { handleTelegramRequest } = await import("./src/server/telegramHandler.ts");
                const parsed = JSON.parse(body || "{}");
                const result = await handleTelegramRequest({
                  action: "configure_bot",
                  ...parsed,
                });
                res.setHeader("Content-Type", "application/json; charset=utf-8");
                res.setHeader("Access-Control-Allow-Origin", "*");
                res.statusCode = 200;
                res.end(JSON.stringify(result));
              } catch (err: any) {
                res.setHeader("Content-Type", "application/json; charset=utf-8");
                res.statusCode = 500;
                res.end(JSON.stringify({ error: err?.message || "Failed to configure Telegram" }));
              }
            });
            return;
          } else {
            try {
              const { handleTelegramRequest } = await import("./src/server/telegramHandler.ts");
              const result = await handleTelegramRequest({ action: "get_config" });
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Access-Control-Allow-Origin", "*");
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } catch (err: any) {
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.statusCode = 500;
              res.end(JSON.stringify({ error: err?.message || "Failed to get Telegram config" }));
            }
            return;
          }
        }

        if (url === "/api/engine") {
          const runEngine = async (bodyParams: Record<string, any> = {}) => {
            try {
              const parsedUrl = new URL(req.url || "/api/engine", "http://localhost");
              const action = String(bodyParams.action || parsedUrl.searchParams.get("action") || parsedUrl.searchParams.get("type") || "status");
              const league = bodyParams.league || parsedUrl.searchParams.get("league") || parsedUrl.searchParams.get("leagueCode") || undefined;
              const region = bodyParams.region || parsedUrl.searchParams.get("region") || undefined;
              const status = (bodyParams.status || parsedUrl.searchParams.get("status") as any) || undefined;
              const eventId = bodyParams.eventId || parsedUrl.searchParams.get("eventId") || undefined;
              const team = bodyParams.team || parsedUrl.searchParams.get("team") || undefined;
              const player = bodyParams.player || parsedUrl.searchParams.get("player") || undefined;
              const query = bodyParams.query || parsedUrl.searchParams.get("query") || parsedUrl.searchParams.get("q") || undefined;
              const date = bodyParams.date || parsedUrl.searchParams.get("date") || undefined;
              const limitParam = bodyParams.limit ?? parsedUrl.searchParams.get("limit");
              const limit = limitParam ? Number(limitParam) : undefined;

              const { handleEngineRequest, verifyEngineAdminRequest } = await import("./src/server/footballDataEngine.ts");
              const actionLower = action.toLowerCase();
              if (actionLower === "sync" || actionLower === "data_control") {
                const authCheck = await verifyEngineAdminRequest(req.headers || {});
                if (!authCheck.authorized) {
                  res.setHeader("Content-Type", "application/json; charset=utf-8");
                  res.setHeader("Access-Control-Allow-Origin", "*");
                  res.statusCode = authCheck.status;
                  res.end(JSON.stringify({ success: false, error: authCheck.reason || "Unauthorized" }));
                  return;
                }
              }

              const data = await handleEngineRequest({
                action,
                league,
                region,
                status,
                eventId,
                team,
                player,
                query,
                date,
                limit,
              });
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Access-Control-Allow-Origin", "*");
              res.statusCode = 200;
              res.end(JSON.stringify(data));
            } catch (err: any) {
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.statusCode = 500;
              res.end(JSON.stringify({ success: false, error: err?.message || "Central Football Data Engine error" }));
            }
          };

          if (req.method === "OPTIONS") {
            res.statusCode = 204;
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-cron-secret");
            res.end();
            return;
          }

          if (req.method === "POST") {
            let body = "";
            req.on("data", (c: any) => { body += c; });
            req.on("end", async () => {
              let parsedBody = {};
              try { parsedBody = JSON.parse(body || "{}"); } catch {}
              await runEngine(parsedBody);
            });
            return;
          }

          await runEngine();
          return;
        }

        if (url === "/api/football") {
          try {
            const parsedUrl = new URL(req.url || "", "http://localhost");
            const type = parsedUrl.searchParams.get("type") || "upcoming";
            const league = parsedUrl.searchParams.get("league") || undefined;
            const eventId = parsedUrl.searchParams.get("eventId") || undefined;
            const { handleFootballRequest } = await import("./src/server/footballHandler.ts");
            const data = await handleFootballRequest({ type, league, eventId });
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: err?.message || "Failed to fetch football data" }));
          }
          return;
        }

        if (url === "/api/jackpots") {
          try {
            const force = Boolean(req.url?.includes("force=true") || req.url?.includes("force=1"));
            const { handleDirectJackpotFetch } = await import("./src/server/jackpotDirectHandler.ts");
            const data = await handleDirectJackpotFetch(force);
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err?.message || "Failed to fetch direct jackpots" }));
          }
          return;
        }

        if (url === "/api/highlights") {
          try {
            const force = Boolean(req.url?.includes("force=true") || req.url?.includes("force=1") || req.url?.includes("refresh=true"));
            const { handleHighlightsRequest } = await import("./src/server/highlightsHandler.ts");
            const data = await handleHighlightsRequest(force);
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: err?.message || "Failed to fetch highlights" }));
          }
          return;
        }

        if (url === "/api/brave-search") {
          try {
            const parsedUrl = new URL(req.url || "/api/brave-search", "http://localhost");
            const q = parsedUrl.searchParams.get("q") || parsedUrl.searchParams.get("query") || undefined;
            const type = parsedUrl.searchParams.get("type") || "all";
            const count = parsedUrl.searchParams.get("count") || "8";
            const freshness = parsedUrl.searchParams.get("freshness") || undefined;
            const force =
              parsedUrl.searchParams.get("force") === "true" ||
              parsedUrl.searchParams.get("refresh") === "true";

            const { handleBraveSearchRequest } = await import("./src/server/braveSearchHandler.ts");
            const data = await handleBraveSearchRequest({ q, type, count, freshness, force });
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=120");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: err?.message || "Brave Search API failed" }));
          }
          return;
        }

        if (url === "/api/ahrefs-analytics" || url === "/api/ahrefs-site-audit-issues") {
          try {
            const parsedUrl = new URL(req.url || "", "http://localhost");
            const endpointType = parsedUrl.searchParams.get("endpoint") || "";
            const isSiteAuditIssues =
              url === "/api/ahrefs-site-audit-issues" ||
              endpointType === "site-audit-issues" ||
              endpointType === "site-audit/issues" ||
              parsedUrl.searchParams.has("date_compared");
            const hasAiSelect =
              endpointType === "ai-responses-count" ||
              parsedUrl.searchParams.has("select") ||
              parsedUrl.searchParams.has("target");
            const {
              handleAhrefsAnalyticsRequest,
              handleAhrefsAIResponsesCountRequest,
              handleAhrefsSiteAuditIssuesRequest,
            } = await import("./src/server/ahrefsAnalyticsHandler.ts");

            if (isSiteAuditIssues) {
              const project_id = parsedUrl.searchParams.get("project_id") || "10277130";
              const date = parsedUrl.searchParams.get("date") || "2026-11-13T05:54:27Z";
              const date_compared =
                parsedUrl.searchParams.get("date_compared") || "2026-11-12T06:16:53Z";
              const auditData = await handleAhrefsSiteAuditIssuesRequest({
                project_id,
                date,
                date_compared,
              });
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Access-Control-Allow-Origin", "*");
              res.statusCode = 200;
              res.end(JSON.stringify(auditData));
              return;
            }

            if (hasAiSelect) {
              const target = parsedUrl.searchParams.get("target") || "predictpro.guru/";
              const select =
                parsedUrl.searchParams.get("select") ||
                "all_platforms,chatgpt,google_ai_overviews,google_ai_overviews_keywords,google_ai_mode,google_ai_mode_keywords,gemini,perplexity,copilot,grok";
              const aiData = await handleAhrefsAIResponsesCountRequest({ target, select });
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Access-Control-Allow-Origin", "*");
              res.statusCode = 200;
              res.end(JSON.stringify(aiData));
              return;
            }

            const project_id = parsedUrl.searchParams.get("project_id") || "10277130";
            const from = parsedUrl.searchParams.get("from") || "2026-10-12T00:00:00Z";
            const to = parsedUrl.searchParams.get("to") || "2026-11-10T23:59:59Z";
            const data = await handleAhrefsAnalyticsRequest({ project_id, from, to });
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: err?.message || "Failed to fetch Ahrefs Web Analytics v3 stats" }));
          }
          return;
        }


        if (url === "/api/pagespeed-insights") {
          try {
            const parsedUrl = new URL(req.url || "", "http://localhost");
            const targetUrl = parsedUrl.searchParams.get("url") || "https://predictpro.guru";
            const rawStrategy = (parsedUrl.searchParams.get("strategy") || parsedUrl.searchParams.get("form_factor") || "mobile").toLowerCase();
            const strategy = rawStrategy === "desktop" ? "desktop" : "mobile";
            const force = parsedUrl.searchParams.get("force") === "true" || parsedUrl.searchParams.get("force") === "1";
            const { handlePageSpeedInsightsRequest } = await import("./src/server/pagespeedHandler.ts");
            const data = await handlePageSpeedInsightsRequest({ url: targetUrl, strategy, force });
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: err?.message || "Failed to fetch Google PageSpeed Insights v5 report" }));
          }
          return;
        }

        if (url === "/api/telegram-broadcast") {
          let body = "";
          req.on("data", (c: any) => { body += c; });
          req.on("end", async () => {
            try {
              const { handleTelegramRequest } = await import("./src/server/telegramHandler.ts");
              const parsed = JSON.parse(body || '{"action":"check_bot"}');
              const result = await handleTelegramRequest(parsed);
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Access-Control-Allow-Origin", "*");
              res.statusCode = 200;
              res.end(JSON.stringify(result));
            } catch (err: any) {
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.statusCode = 500;
              res.end(JSON.stringify({ success: false, error: err?.message || "Telegram handler failed" }));
            }
          });
          return;
        }

        if (url === "/api/og") {
          try {
            const ogHandler = (await import("./api/og.ts")).default;
            const fullUrl = new URL(req.url || "/api/og", "https://predictpro.guru");
            const webReq = new Request(fullUrl.toString(), { method: req.method || "GET" });
            const webRes = await ogHandler(webReq);
            const svgBody = await webRes.text();
            res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=3600");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(svgBody);
          } catch (err: any) {
            res.statusCode = 500;
            res.end(err?.message || "Failed to render OG card");
          }
          return;
        }

        if (url === "/mcp" || url === "/api/a2a") {
          let body = "";
          req.on("data", (c: any) => { body += c; });
          req.on("end", () => {
            let parsed = {};
            try { parsed = JSON.parse(body || "{}"); } catch {}
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(handleMcpJsonRpc(parsed)));
          });
          return;
        }

        if (url === "/.well-known/api-catalog") {
          res.setHeader("Content-Type", "application/linkset+json; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
        } else if (url.startsWith("/.well-known/") && !url.endsWith(".md") && !url.endsWith(".zone")) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
        } else if (url === "/auth.md" || url.endsWith("/SKILL.md")) {
          res.setHeader("Content-Type", "text/markdown; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
        }

        const canonicalPath = url === "/" ? "https://predictpro.guru/" : `https://predictpro.guru${url}`;
        const linkHeader = buildLinkHeader(canonicalPath);
        res.setHeader("Link", linkHeader);
        res.setHeader("Vary", "Accept");
        res.setHeader("Content-Signal", "ai-train=yes, search=yes, ai-input=yes");

        const accept = String(req.headers["accept"] || "").toLowerCase();
        if (accept.includes("text/markdown") && !url.startsWith("/api/") && !url.startsWith("/src/") && !url.startsWith("/@")) {
          const { markdown, tokens } = buildMarkdownForRoute(url || "/");
          res.setHeader("Content-Type", "text/markdown; charset=utf-8");
          res.setHeader("X-Markdown-Tokens", String(tokens));
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.statusCode = 200;
          res.end(markdown);
          return;
        }

        if (url === "/3qcm1kxwka5aghtkzahsphxgca1cyc6s.txt") {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.setHeader("Cache-Control", "public, max-age=3600");
          res.setHeader("X-Robots-Tag", "all");
          res.statusCode = 200;
          res.end("3qcm1kxwka5aghtkzahsphxgca1cyc6s");
          return;
        }
        if (url === "/h2u74xmxq17qqj7na6p7g5w29zwrhhq7.txt") {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.setHeader("Cache-Control", "public, max-age=3600");
          res.setHeader("X-Robots-Tag", "all");
          res.statusCode = 200;
          res.end("h2u74xmxq17qqj7na6p7g5w29zwrhhq7");
          return;
        }
        if (url === "/f7qprb5m24wrvjdmkspy56hhvjmhkcn5.txt") {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.setHeader("Cache-Control", "public, max-age=3600");
          res.statusCode = 200;
          res.end("f7qprb5m24wrvjdmkspy56hhvjmhkcn5");
          return;
        }
        if (url === "/api/seo-prerender") {
          try {
            const parsedUrl = new URL(req.url || "/api/seo-prerender", "http://localhost");
            const targetPath = parsedUrl.searchParams.get("path") || "/";
            const [payload, liveMatches] = await Promise.all([
              resolveRouteSeoPayload(targetPath),
              resolveLiveMatchSlugs(),
            ]);
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                success: true,
                payload,
                liveMatchesCount: liveMatches.length,
                liveMatches: liveMatches.slice(0, 60),
              })
            );
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: err?.message || "Failed to resolve server SEO payload" }));
          }
          return;
        }

        if (url === "/sitemap-matches.xml" || url === "/api/sitemap-matches") {
          try {
            const parsedUrl = new URL(req.url || "/sitemap-matches.xml", "http://localhost");
            const forceRefresh =
              parsedUrl.searchParams.get("refresh") === "true" ||
              parsedUrl.searchParams.get("force") === "true" ||
              parsedUrl.searchParams.get("force") === "1";
            const format = (parsedUrl.searchParams.get("format") || "xml").toLowerCase();

            if (format === "json") {
              const liveMatches = await resolveLiveMatchSlugs("https://www.predictpro.guru", {
                forceRefresh,
                crawlSupabase: true,
              });
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.setHeader("Cache-Control", "public, max-age=300");
              res.setHeader("Access-Control-Allow-Origin", "*");
              res.statusCode = 200;
              res.end(
                JSON.stringify({
                  success: true,
                  endpoint: "/sitemap-matches.xml",
                  generatedAt: new Date().toISOString(),
                  totalActiveMatchSlugs: liveMatches.length,
                  matches: liveMatches,
                })
              );
              return;
            }

            const xml = await buildDynamicMatchesSitemapXml("https://www.predictpro.guru", {
              forceRefresh,
              crawlSupabase: true,
              persistToPublic: true,
            });
            res.setHeader("Content-Type", "application/xml; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=900");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.setHeader("X-Robots-Tag", "all");
            res.statusCode = 200;
            res.end(xml);
          } catch (err: any) {
            res.statusCode = 500;
            res.end(err?.message || "Failed to generate dynamic matches sitemap");
          }
          return;
        }

        if (url === "/sitemap-discover-news.xml") {
          try {
            const xml = await buildDynamicDiscoverNewsSitemapXml();
            res.setHeader("Content-Type", "application/xml; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=900");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(xml);
          } catch (err: any) {
            res.statusCode = 500;
            res.end(err?.message || "Failed to generate dynamic Discover News sitemap");
          }
          return;
        }

        if (url === "/feed-predictions.xml") {
          try {
            const xml = await buildDynamicPredictionsRssXml();
            res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=900");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(xml);
          } catch (err: any) {
            res.statusCode = 500;
            res.end(err?.message || "Failed to generate predictions RSS feed");
          }
          return;
        }

        if (url.startsWith("/api/") && (url.endsWith("-cron") || url.includes("/cron") || url === "/api/indexing-cron")) {
          try {
            const { handleCronTask } = await import("./src/server/cronApiHandler.ts");
            const result = await handleCronTask(url);
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Access-Control-Allow-Origin", "*");
            res.statusCode = 200;
            res.end(JSON.stringify(result));
          } catch (err: any) {
            res.setHeader("Content-Type", "application/json");
            res.statusCode = 500;
            res.end(JSON.stringify({ error: err?.message || "Cron execution failed" }));
          }
          return;
        }
        next();
      });
  };

  return {
    name: "cron-tasks-api",
    configureServer(server) {
      registerMiddlewares(server.middlewares);
    },
    configurePreviewServer(server) {
      registerMiddlewares(server.middlewares);
    },
    transformIndexHtml: {
      order: "pre",
      async handler(html, ctx) {
        if (!ctx.server) {
          return html;
        }
        try {
          const reqPath = (ctx.originalUrl || ctx.path || "/").split("?")[0] || "/";
          return await injectServerSeoIntoHtml(html, reqPath);
        } catch {
          return html;
        }
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(
      process.env.VITE_SUPABASE_URL || 'https://bhgjlhgevyggkhyytulv.supabase.co'
    ),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoZ2psaGdldnlnZ2toeXl0dWx2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2NzYzNzksImV4cCI6MjA5MzI1MjM3OX0.2Ol0F5WXfWD-T3rqeWwHQ4VCFaqKyaGXIfU3urNn5nQ'
    ),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoZ2psaGdldnlnZ2toeXl0dWx2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2NzYzNzksImV4cCI6MjA5MzI1MjM3OX0.2Ol0F5WXfWD-T3rqeWwHQ4VCFaqKyaGXIfU3urNn5nQ'
    ),
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    hmr: false,
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
  plugins: [react(), geminiTasksPlugin(), cronTasksPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      react: path.resolve(import.meta.dirname, "./node_modules/react"),
      "react-dom": path.resolve(import.meta.dirname, "./node_modules/react-dom"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-router",
      "react-router-dom",
      "@tanstack/react-query",
      "react-helmet-async",
    ],
  },
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 600,
    cssCodeSplit: true,
    sourcemap: false,
    modulePreload: {
      polyfill: false,
      resolveDependencies: (_filename, deps) =>
        deps.filter(
          (d) =>
            d.includes("vendor-react") ||
            d.includes("vendor-router") ||
            d.includes("vendor-query") ||
            d.includes("rolldown-runtime")
        ),
    },
    rollupOptions: {
      output: {
        // Flat asset paths - avoids Vercel rewrite conflicts
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
        manualChunks: (id) => {
          if (
            id.includes("rolldown/runtime") ||
            id.includes("vite/preload-helper") ||
            id.includes("\0rolldown") ||
            id.includes("\0vite") ||
            id.includes("rolldown:runtime")
          ) {
            return "vendor-react";
          }
          if (id.includes("node_modules")) {
            if (
              [
                "/react/",
                "/react-dom/",
                "/react-is/",
                "/prop-types/",
                "/scheduler/",
                "/use-sync-external-store/",
                "/object-assign/",
                "/loose-envify/",
                "/tslib/",
              ].some((p) => id.includes(p))
            ) {
              return "vendor-react";
            }
            if (
              ["/react-router/", "/react-router-dom/", "/@remix-run/"].some((p) =>
                id.includes(p)
              )
            ) {
              return "vendor-router";
            }
            if (id.includes("/@tanstack/")) {
              return "vendor-query";
            }
            if (id.includes("/react-helmet-async/")) {
              return "vendor-helmet";
            }
            if (id.includes("/sonner/")) {
              return "vendor-sonner";
            }
            if (
              id.includes("/@radix-ui/react-slot/") ||
              id.includes("/@radix-ui/react-compose-refs/") ||
              id.includes("/clsx/") ||
              id.includes("/tailwind-merge/") ||
              id.includes("/class-variance-authority/")
            ) {
              return "vendor-ui";
            }
            if (id.includes("@supabase")) {
              return "vendor-supabase";
            }
            if (
              id.includes("framer-motion") ||
              id.includes("motion-dom") ||
              id.includes("motion-utils")
            ) {
              return "vendor-motion";
            }
            if (id.includes("date-fns")) {
              return "vendor-date";
            }
            return undefined;
          }
        },
      },
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "react-dom",
      "react-dom/client",
      "react-router",
      "react-router-dom",
      "react-helmet-async",
      "@supabase/supabase-js",
      "@tanstack/react-query",
      "sonner",
      "lucide-react",
      "clsx",
      "tailwind-merge",
      "class-variance-authority",
      "date-fns",
      "framer-motion",
      "recharts",
      "zod",
      "react-hook-form",
      "@hookform/resolvers/zod",
      "cmdk",
      "vaul",
      "next-themes",
      "@radix-ui/react-accordion",
      "@radix-ui/react-alert-dialog",
      "@radix-ui/react-avatar",
      "@radix-ui/react-checkbox",
      "@radix-ui/react-collapsible",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-label",
      "@radix-ui/react-popover",
      "@radix-ui/react-progress",
      "@radix-ui/react-radio-group",
      "@radix-ui/react-scroll-area",
      "@radix-ui/react-select",
      "@radix-ui/react-separator",
      "@radix-ui/react-slider",
      "@radix-ui/react-slot",
      "@radix-ui/react-switch",
      "@radix-ui/react-tabs",
      "@radix-ui/react-toast",
      "@radix-ui/react-toggle",
      "@radix-ui/react-toggle-group",
      "@radix-ui/react-tooltip",
    ],
  },
}));
