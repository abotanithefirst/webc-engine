# Shufa — optional WebC software graphics engine

Shufa is a separately instantiated WebAssembly RGBA8 rasterizer written in C. It draws into linear memory and presents its framebuffer through a standard HTML canvas 2D context. No WebGL, dependencies, inline JavaScript permission or graphics initialization is required for ordinary WebC applications.

## Quick start

Run `npm start` and open `http://127.0.0.1:8080/web/shufa.html`. The supplied `examples/shufa.wc` animates a scene using Shufa. To rebuild all examples, run `npm run build`.

```c
int main() {
    html_set(`<canvas id="screen"></canvas>`);
    if (!shufa_available()) return 0;
    int screen = shufa_create(dom_query("#screen"), 640, 360);
    shufa_clear(screen, 0x182840ff);
    shufa_rect(screen, 30, 30, 180, 90, 0x3890d0ff);
    shufa_triangle(screen, 300, 10, 400, 200, 200, 200, 0xf8bc55ff);
    shufa_circle(screen, 500, 150, 50, 0xc85060ff);
    shufa_present(screen);
    shufa_destroy(screen);
    return 0;
}
```

The last presented image stays in the canvas after the surface is destroyed or the process exits. For animation, draw several primitives and call `shufa_present` once per frame; use `sleep(16)` to yield between frames.

## WebC API

| Signature | Operation |
|---|---|
| `bool shufa_available()` | Check browser/WASM support; returns false on the headless default host. |
| `int shufa_rgba(int r, int g, int b, int a)` | Pack low 8 bits of each channel into `0xRRGGBBAA`. |
| `int shufa_create(int canvas, int width, int height)` | Open a process-owned surface on an existing DOM canvas handle. |
| `void shufa_clear(int s, int color)` | Fill every pixel. |
| `void shufa_pixel(int s, int x, int y, int color)` | Set one clipped pixel. |
| `void shufa_rect(int s, int x, int y, int w, int h, int color)` | Fill a clipped rectangle; nonpositive extent is a no-op. |
| `void shufa_line(int s, int x1, int y1, int x2, int y2, int color)` | Draw a clipped one-pixel Bresenham line. |
| `void shufa_triangle(int s, int ax, int ay, int bx, int by, int cx, int cy, int color)` | Fill a triangle with incremental edge equations and top-left coverage. |
| `void shufa_circle(int s, int x, int y, int radius, int color)` | Fill a clipped circle with horizontal spans. |
| `void shufa_present(int s)` | Copy dirty framebuffer to persistent ImageData and display it. Repeated calls without drawing do nothing. |
| `void shufa_destroy(int s)` | Free surface resources. |

Coordinates start at the top left. Colors are straight RGBA; drawing overwrites the destination (no alpha blending yet). Coordinates saturate at ±1,000,000 to bound arithmetic; negative circle radii are ignored. Maximum dimensions are 2048×2048. Browser environments allow up to 16 live surfaces and 32 MiB of total framebuffer storage (additional ImageData and WASM overhead are separate). Only one active surface per canvas; foreign handles fault. A process exit, fault or kill frees its surfaces. Calls are synchronous and large draws can exceed a short scheduler timeslice. No GPU acceleration, textures, fonts, antialiasing or 3D pipeline in this release.

## JavaScript API

`import {ShufaSurface, rgba} from './src/shufa.js'`. Instantiate `new ShufaSurface(canvas, width, height)`, then call `clear`, `pixel`, `rect`, `line`, `triangle`, `circle`, `present`, and `destroy`. `pixels` is the direct RGBA `Uint8ClampedArray` view; if editing it directly, set `surface.dirty = true` before presenting. `ShufaSurface.available()` checks WASM compilation. The host-side limits apply to WebC-owned surfaces; direct JS users manage their own resources.

`native/shufa.c` is the source; `src/shufa.wasm` is the prebuilt binary. `npm run build:native` regenerates the native binaries and their embedded JS payload. Clang with the wasm32 target and wasm-ld is only needed for this rebuild; the shipped runtime requires no compiler or extra download.
