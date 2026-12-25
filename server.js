/**
 * SS Mobile Shop — Multi-Port Localhost Server
 * Serves all 3 themes on separate ports with direct /customer & /admin panels:
 *   Theme 1 (Obsidian Glass): http://localhost:3001  (/customer | /admin)
 *   Theme 2 (Aurora Light):   http://localhost:3002  (/customer | /admin)
 *   Theme 3 (Emerald Luxury): http://localhost:3003  (/customer | /admin)
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp"
};

const SERVERS = [
  { name: "Theme 1 — Obsidian Glass", port: 3001, defaultFile: "theme1-obsidian-glass.html" },
  { name: "Theme 2 — Aurora Light", port: 3002, defaultFile: "theme2-aurora-light.html" },
  { name: "Theme 3 — Emerald Luxury", port: 3003, defaultFile: "theme3-emerald-luxury.html" }
];

function startServer(cfg) {
  const server = http.createServer((req, res) => {
    const cleanPath = (req.url || "/").split("?")[0];

    let targetFile = cfg.defaultFile;
    if (cleanPath === "/" || cleanPath === "/customer" || cleanPath === "/admin") {
      targetFile = cfg.defaultFile;
    } else {
      targetFile = path.basename(cleanPath);
    }

    const fullPath = path.join(ROOT, targetFile);
    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found: " + targetFile);
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    fs.createReadStream(fullPath).pipe(res);
  });

  server.listen(cfg.port, "127.0.0.1", () => {
    console.log(`[${cfg.name}]`);
    console.log(`  Customer Panel -> http://localhost:${cfg.port}/customer`);
    console.log(`  Admin Panel    -> http://localhost:${cfg.port}/admin`);
  });

  server.on("error", (err) => {
    console.error(`Failed to start ${cfg.name} on port ${cfg.port}:`, err.message);
  });
}

SERVERS.forEach(startServer);
