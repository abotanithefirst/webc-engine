# WebC 0.5.0 — Standard library and ecosystem

- One frontend for browser and Node: source imports, C-style `#include`, forward declarations, `char` (int alias), and `void` parameter lists.
- `wcslib`: math, strings, memory, stdio, JSON, async, and browser modules written in WebC; embedded source is generated from `wcslib/*.wc` so browsers need no filesystem access.
- Explicit async function declarations and await expressions, using the existing suspendable VM frames; non-polling child-process joins and cancellation signals for browser imports and HTTP.
- Typed JavaScript imports, JS-to-WebC Promise invocation, HTTP methods, DOM class and checkbox access. Inline JS still disabled by default.
- Kipu package manager with local or HTTP registry dependencies, exact version selection, transitive dependencies, exports, SHA-256 lockfiles and cache, packing, static-registry publishing and building.
- WCB v5 appends new host calls without renumbering the existing ABI. WCB v1–v4 remain readable. Numeric WASM and Shufa remain intact.

See [WEBC-0.5.md](WEBC-0.5.md) for syntax, semantics, CLI and limitations.
