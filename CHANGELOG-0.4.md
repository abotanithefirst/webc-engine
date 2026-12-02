# WebC 0.4.0

## Execution architecture

* Verified WCB v1–v4 continues to be the portable bytecode. The loader identifies numeric-only closed call graphs with no strings, host calls or host effects. Hot functions (backward branches, large bodies, or calls to hot eligible functions) enter a C-built WASM interpreter automatically when starting a fresh frame with at least 64 instructions of budget remaining.
* The native VM executes whole numeric call trees, including recursion, in batches of at most 8192 instructions. It preserves signed 32-bit wraparound, boolean types at JS boundaries, fault semantics, exact instruction accounting, the 256-frame limit and scheduler preemption. Suspended processes preserve their own native frame and operand state; the environment reuses one lazy WASM instance. The native scratch memory is about 18 MiB of linear memory, allocated only when needed. Very large modules (over 1,048,576 decoded instructions) remain on JS. The verified WCB itself is unchanged for old programs.
* Short functions and host/string-bearing paths retain JS execution. Buffer byte/word host operations now bypass transient argument arrays and per-call closures. `new WebCEnvironment({wasm:false})`, `createBrowserEnvironment({wasm:false,...})` and `bootPage({wasm:false,...})` disable numeric acceleration. WASM compilation failures automatically fall back to JS. `env.wasmInstructions` reports the actual accelerated instruction count. This is a WASM interpreter, not a direct native-code compiler or full C implementation.
* The development server serves `.wasm` as `application/wasm` and permits `wasm-unsafe-eval` without enabling arbitrary JavaScript eval. Existing explicit inline JS opt-in remains separate.

## Language

* `do { ... } while (condition);`, `switch` / `case` / `default` with fallthrough, `break`, and loop `continue` through a nested switch. Case labels accept signed integer literals or global named integer constants; use braced blocks for case-local declarations and initialize shared locals before the switch.
* Right-associative assignment expressions, ternary `?:` with lazy branches, prefix and postfix `++` / `--`, unary `+`, all arithmetic and bitwise compound assignments including `>>>=`.
* Integer truthiness in conditions, `!`, `&&` and `||` (nonzero is true); logical operators still return typed bool. Explicit `(int)` and `(bool)` casts. Single UTF-16-code-unit character literals with `\n`, `\r`, `\t`, `\0`, escaped quote/backslash support. Multiple local declarations in one statement.
* Evaluation is left-to-right and integer operations wrap to signed 32 bits. Assignments and return types remain checked; no arbitrary pointers, structs, native C ABI, floating point or full C preprocessor. Comma expressions are not implemented.
* New bounded buffer functions: `buf_get32(handle,offset)`, `buf_put32(handle,offset,value)` (little endian), `buf_fill(handle,offset,count,value)`, `buf_copy(src,srcOffset,dst,dstOffset,count)` (overlap safe). These preserve process ownership and bounds checking.

## Shufa

New optional WASM rasterizer. See [SHUFA.md](SHUFA.md) for the canvas API, limits and example. The new hosts require WCB v4; the compiler still emits v2/v3 when none of the v4 hosts are used.

## Build and test

```sh
npm run build       # regenerate .wcb examples, including Shufa
npm test            # old and new regressions
npm run bench       # JS vs WASM; Shufa CPU-only benchmark
npm run build:native # optional; clang + wasm-ld needed
node tools/browser-smoke.mjs # optional Chromium-based browser integration check
npm start
```
