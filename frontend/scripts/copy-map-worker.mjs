// Copies MapLibre's web worker into public/ so the browser can load it as a plain file.
// The bundler does not serve it from node_modules. Runs before `dev` and `build` (see package.json),
// so the worker always matches the installed maplibre-gl version.
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public", { recursive: true });
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre-gl-worker.mjs");
