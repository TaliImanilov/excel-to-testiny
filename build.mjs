import { build } from "esbuild";

// Bundle the server + all its imports (including the HTML page as an inlined
// string) into a single CommonJS file that pkg can turn into an .exe.
await build({
  entryPoints: ["server.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node18",
  outfile: "dist/server.cjs",
  loader: { ".html": "text", ".png": "dataurl" },
  logLevel: "info",
});

console.log("Bundled -> dist/server.cjs");
