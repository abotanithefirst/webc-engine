# WebC 0.4 performance report

Measured locally using Node.js 22.16.0, clang 17 wasm32 build, Linux x86-64. `npm run bench` alternates JS/WASM execution order; first three runs per mode are discarded, and medians of seven measured runs per mode are reported. Compilation/loading are outside the timed section; lazy native initialization is included. Results vary by hardware and runtime.

| Workload | JS median (ms) | WASM-enabled median (ms) | Speedup | WCB instructions executed in WASM |
|---|---:|---:|---:|---:|
| Arithmetic and calls, 200,000 iterations | 194.84 | 10.18 | 19.15× | 3,600,010 / 3,600,010 |
| Existing x86 demo | 23.02 | 22.41 | 1.03× | 0 / 417,466 |

Both modes returned identical exit codes (511730400 and 0) and identical instruction counts. The x86 demonstration is host-heavy; its functions do not form an eligible hot numeric-only graph. It does not receive the same acceleration. JS fast paths help byte/word buffer operations, but the observed small x86 timing difference is not evidence of a meaningful WASM speedup.

Shufa's CPU-only rasterization benchmark (640×360, clear + filled triangle + circle + rectangle + line) measured **0.312 ms/frame**, around 3,210 CPU-only frames/s. It excludes `present()`, canvas upload, compositing, browser scheduling and display refresh; this is not displayed FPS. No GPU comparison is claimed.

Tests: all 44 original and new Node tests passed, including accelerated vs JS fault/return equivalence, native scheduler budgets, recursive calls, cross-process/module switching, v4 validation, Shufa pixel checks, max-size surfaces and handle ownership. See `tools/browser-smoke.mjs` for a separate real Chromium integration check.

Browser validation: a real headless Chromium smoke test was attempted but timed out in this container. The Node canvas-adapter and WASM pixel-buffer tests passed; actual browser presentation and CSP execution remain to be verified on a browser that starts successfully.
