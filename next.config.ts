import { copyFileSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";

// Serve the worker, WebAssembly and language packs locally, including offline/private deployments.
export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_BUILD) {
    const target = join(process.cwd(), "public", "ocr");
    mkdirSync(target, { recursive: true });
    for (const asset of [
      "tesseract.js/dist/worker.min.js",
      "tesseract.js-core/tesseract-core-lstm.wasm.js",
      "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
      "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
      "@tesseract.js-data/vie/4.0.0_best_int/vie.traineddata.gz",
    ]) {
      copyFileSync(join(process.cwd(), "node_modules", asset), join(target, basename(asset)));
    }
  }
  return { allowedDevOrigins: ["192.168.1.217"] };
}
