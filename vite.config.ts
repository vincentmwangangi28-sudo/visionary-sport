import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { injectServerSeoIntoHtml } from "./src/server/seoPrerenderService.ts";
import {
  handleNodeApiAndAgentRequest,
  prewarmPublicDiscoveryCache,
} from "./src/server/apiRouter.ts";

function unifiedApiAndCronPlugin(): Plugin {
  const registerMiddlewares = (middlewares: any) => {
    prewarmPublicDiscoveryCache();

    // Auto-start autonomous server-side cron scheduler on boot
    import("./src/server/cronScheduler.ts")
      .then(({ startAutonomousScheduler }) => {
        startAutonomousScheduler();
      })
      .catch(() => {});

    middlewares.use(async (req: any, res: any, next: any) => {
      try {
        const handled = await handleNodeApiAndAgentRequest(req, res);
        if (handled) return;
      } catch (err: any) {
        if (!res.headersSent) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.statusCode = 500;
          res.end(JSON.stringify({ success: false, error: err?.message || "Middleware error" }));
          return;
        }
      }
      next();
    });
  };

  return {
    name: "predictpro-unified-api-and-cron",
    configureServer(server) {
      process.env.PREDICTPRO_VITE_DEV = "1";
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
          const seoHtml = await injectServerSeoIntoHtml(html, reqPath);
          return seoHtml.replace(
            /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/i,
            (_m, prefix, policy, suffix) => {
              const devPolicy = String(policy)
                .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
                .replace(/\s*require-trusted-types-for\s+'script';?/gi, "")
                .replace(/\s*trusted-types\s+[^;]+;?/gi, "")
                .replace(/\s*upgrade-insecure-requests;?/gi, "");
              return `${prefix}${devPolicy}${suffix}`;
            }
          );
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
  plugins: [react(), unifiedApiAndCronPlugin()],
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
            if (id.includes("/lucide-react/")) {
              return "vendor-icons";
            }
            if (id.includes("/@radix-ui/")) {
              return "vendor-radix";
            }
            if (
              id.includes("/recharts/") ||
              id.includes("/d3-") ||
              id.includes("/victory-vendor/")
            ) {
              return "vendor-charts";
            }
            return undefined;
          }
          if (
            id.includes("/src/components/admin/") ||
            /\/src\/pages\/Admin[A-Za-z]*\.tsx$/.test(id)
          ) {
            if (
              /(?:Indexing|SEO|Ahrefs|AppStore|PartnerWidget|SocialProof|SocialStory)/i.test(id)
            ) {
              return "chunk-admin-seo";
            }
            if (
              /(?:Revenue|Payments|Store|Affiliate|Promo|Jackpot|Clv|BroadcastBanner)/i.test(id)
            ) {
              return "chunk-admin-monetization";
            }
            if (
              /(?:Users|UserAnalysis|UserRoles|CustomAdmins|Community|AuditLog|Errors|Diagnostics|Database|ExternalApis)/i.test(
                id
              )
            ) {
              return "chunk-admin-users";
            }
            return "chunk-admin-core";
          }
          if (
            /\/src\/pages\/.*(?:Calculator|Simulator|Converter|Matrix|Auditor|LabPage)\.tsx$/.test(
              id
            )
          ) {
            return "chunk-tools";
          }
          if (
            /\/src\/pages\/(?:Over|Under|Asian|Btts|BTTS|CleanSheet|CorrectScore|DoubleChance|Draw|Exact|FirstHalf|SecondHalf|Halftime|HomeOver|HomeWin|AwayOver|AwayUnder|AwayWin|BothHalves|Cards|Corners|EuropeanHandicap|Multigoals|ScoreDraw|ShotsOnTarget|TeamOver|WinAnd|WinEither|WinToNil|WinningMargin|AnytimeGoalscorer|BetBuilder|Daily2Odds|FiveOdds|TwoOdds|Rollover|SureWin|RefereeStats).*\.tsx$/.test(
              id
            )
          ) {
            return "chunk-markets";
          }
          if (/\/src\/pages\/[A-Za-z0-9]+Predictions\.tsx$/.test(id)) {
            return "chunk-leagues";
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
