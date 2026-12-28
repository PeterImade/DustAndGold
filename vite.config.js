import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Dev only: runs functions/api/subscribe.js the way Cloudflare Pages will
function localApi(env) {
  return {
    name: "local-api",
    configureServer(server) {
      server.middlewares.use("/api/subscribe", async (req, res) => {
        let raw = "";
        for await (const chunk of req) raw += chunk;
        try {
          const mod = await server.ssrLoadModule("/functions/api/subscribe.js");
          const request = new Request("http://localhost/api/subscribe", {
            method: req.method,
            headers: { "content-type": "application/json" },
            body: req.method === "POST" ? raw : undefined,
          });
          const handler = req.method === "POST" ? mod.onRequestPost : mod.onRequest;
          const response = await handler({ request, env });
          res.statusCode = response.status;
          res.setHeader("Content-Type", "application/json");
          res.end(await response.text());
        } catch (err) {
          console.error(err);
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Something went wrong. Please try again." }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ""); // reads .env.local
  return { plugins: [react(), localApi(env)] };
});