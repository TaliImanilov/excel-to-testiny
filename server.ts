import http from "http";
import { exec } from "child_process";
import { createFromRows, createFolder, setApiKey, Row, Mapping } from "./testiny-api";
// The page is bundled in at build time (esbuild "text" loader) so the exe is self-contained.
import htmlTemplate from "./switch-config.html";
// The icon is bundled as a data URL and injected as the page favicon.
import iconDataUrl from "./icon.png";
// The logo is bundled as a data URL and injected as the Switch tab's left background.
import logoDataUrl from "./logo.png";

const html = htmlTemplate
  .replace(
    "<!--FAVICON-->",
    `<link rel="icon" type="image/png" href="${iconDataUrl}">`
  )
  .replace(
    "<!--LOGOCSS-->",
    `<style>:root{--logo-bg:url("${logoDataUrl}")}</style>`
  );

const PORT = Number(process.env.PORT ?? 5173);
const APP_URL = `http://localhost:${PORT}`;

// Opens the given URL in the default browser (Windows / macOS / Linux).
function openBrowser(url: string) {
  const cmd = process.platform === "win32" ? `start "" "${url}"`
    : process.platform === "darwin" ? `open "${url}"`
    : `xdg-open "${url}"`;
  exec(process.platform === "win32" ? `cmd /c ${cmd}` : cmd, () => { /* ignore */ });
}

// Reads the JSON body of a request.
function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

interface WebRow { title?: string; action?: string; expected?: string; }
interface RunPayload {
  rows: WebRow[];
  mapping: Mapping;
  folderId?: number | null;      // parent folder the new folder is created under
  newFolderName?: string | null; // name of the folder to create for these tests
  apiKey?: string;
}

const server = http.createServer(async (req, res) => {
  // ─── Serve the UI ───────────────────────────────────────────────────────
  if (req.method === "GET" && (req.url === "/" || req.url === "/switch-config.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }

  // ─── Run the conversion against Testiny ─────────────────────────────────
  if (req.method === "POST" && req.url === "/api/run") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    let payload: RunPayload;
    try {
      payload = JSON.parse(await readBody(req));
    } catch {
      res.writeHead(400).end(JSON.stringify({ ok: false, error: "Invalid JSON body" }));
      return;
    }

    // Prefer the key sent from the web UI; fall back to the env var.
    const key = payload.apiKey?.trim() || process.env.TESTINY_API_KEY || "";
    if (!key) {
      res.writeHead(400).end(JSON.stringify({
        ok: false,
        error: "לא הוזן מפתח API. הזינו מפתח בשדה בדף.",
      }));
      return;
    }
    setApiKey(key);

    const rows: Row[] = (payload.rows ?? []).map((r) => ({
      title: r.title?.trim() || null,
      action: r.action?.trim() || null,
      expectedResult: r.expected?.trim() || null,
    }));

    // Capture the console output produced during the run so we can show it in the UI.
    const log: string[] = [];
    const originalLog = console.log;
    console.log = (...args: unknown[]) => {
      log.push(args.map(String).join(" "));
      originalLog(...args);
    };

    try {
      const parentFolderId = payload.folderId != null ? Number(payload.folderId) : undefined;

      // Create a new folder to hold these tests (named after the Excel file by default),
      // placed under the given parent folder. Fall back to the parent itself if no name given.
      let targetFolderId = parentFolderId;
      const folderName = payload.newFolderName?.trim();
      if (folderName) {
        targetFolderId = await createFolder(folderName, parentFolderId);
        console.log(`Folder: ${folderName} (created under ${parentFolderId ?? "root"})`);
      }

      await createFromRows(rows, targetFolderId, payload.mapping);
      console.log = originalLog;
      res.writeHead(200).end(JSON.stringify({ ok: true, rowCount: rows.length, folderId: targetFolderId, log }));
    } catch (e: any) {
      console.log = originalLog;
      res.writeHead(500).end(JSON.stringify({ ok: false, error: e?.message ?? String(e), log }));
    }
    return;
  }

  // ─── Stop the server ────────────────────────────────────────────────────
  if (req.method === "POST" && req.url === "/api/shutdown") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" })
       .end(JSON.stringify({ ok: true }));
    console.log("\n  ■ Shutdown requested from the web page. Stopping…\n");
    server.close();
    setTimeout(() => process.exit(0), 200); // give the response time to flush
    return;
  }

  res.writeHead(404).end("Not found");
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    // Already running (e.g. the user double-clicked twice) — just open the existing page.
    console.log(`\n  The tool is already running. Opening ${APP_URL} …\n`);
    openBrowser(APP_URL);
    setTimeout(() => process.exit(0), 500);
  } else {
    console.error("Server error:", err.message);
    process.exit(1);
  }
});

server.listen(PORT, () => {
  console.log(`\n  ==============================================`);
  console.log(`   Excel -> Testiny is running.`);
  console.log(`   In your browser:  ${APP_URL}`);
  console.log(`   Keep this window open. Close it to stop.`);
  console.log(`  ==============================================\n`);
  openBrowser(APP_URL);
});
