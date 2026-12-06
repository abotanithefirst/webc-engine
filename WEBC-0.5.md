# WebC 0.5 — Language and ecosystem guide

Requires Node.js 20+. No npm runtime dependencies. Install locally with `npm install -g .` (or use `node src/kipu.js` and `node src/webcc.js`).

## Unified frontend

```c
#include <wcslib/math.h>
import "wcslib/string";
#include "./helpers.wc"
int twice(int);
int main(void) {
    char initial = 'A';
    return twice(gcd(initial, 10));
}
int twice(int n) { return n * 2; }
```

Imports are resolved once per canonical source identity. All imported source units are compiled together into a single WCB binary with global function and constant names; conflicting declarations, duplicate definitions and cycles are rejected. A prototype must have a matching definition; names in prototype parameter lists are optional. `char` is an alias of the signed 32-bit `int`, not a separate byte type. `#include` is a source import, not a general C preprocessor. The frontend is C-like, not ISO C; it does not provide C pointers, structs, native arrays, macros, floating-point arithmetic or C ABI compatibility. `int`, `bool`, `string`, `void` and the existing control-flow and arithmetic constructs remain available.

CLI `webcc file.wc -o file.wcb` and Kipu both call the same `compile` function as browser applications. The direct JS API accepts a synchronous `resolveImport(spec, from)` callback returning `{id, source}` for external source imports; pre-load remote source into a map if compiling inside a browser. Standard modules are built in. Package dependencies are normally linked at build time, not fetched by the browser runtime.

## wcslib

| Import | Functions |
| --- | --- |
| `wcslib/math` | `abs`, `min`, `max`, `clamp`, `gcd`, `powi` |
| `wcslib/string` | `substr`, `index_of`, `starts_with`, `ends_with`, `trim`, `upper`, `lower`, `atoi`, `itoa`, `replace_all` |
| `wcslib/memory` | `malloc`, `free`, `memset`, `memcpy` |
| `wcslib/stdio` | `puts`, `putchar`, `assert` |
| `wcslib/json` | `json_string`, `json_field`, `json_put` |
| `wcslib/async` | `delay`, `receive`, `join` |
| `wcslib/browser` | `http_get`, `http_post`, `call_js`, `call_js_int`, `call_js_bool`, `call_js_void`, `query`, `text`, `on` |
| `wcslib/all` | All of the above |

Imports may also use `.h` suffixes with `#include`. Libraries use WebC's existing signed 32-bit wraparound math; strings use UTF-16 code units. Memory functions take process-owned checked integer buffer handles and offsets, not native pointers. `atoi` faults on invalid or out-of-range decimal input. `json_field` returns JSON-encoded field text (empty string if missing), and `json_put` accepts an encoded JSON value. `json_has` checks field presence; `random_int(n)` returns a noncryptographic random integer from 0 to n-1. `wc_assert` faults on a false condition. Run `npm run build:stdlib` after editing library source.

## Asynchrony and concurrency

```c
import "wcslib/async";
async int worker(int n) {
    await delay(10);
    return n * 2;
}
async int main(void) {
    int first = spawn("worker", 20);
    int second = spawn("worker", 1);
    int a = await join(first);
    int b = await join(second);
    return a + b;
}
```

An `async` function has an ordinary typed return value; `await` calls it in the current VM process, retaining locals and operand stacks across suspension. It does not create a JS Promise object in the language. `await` may appear only inside async functions and must target a direct async user-function call or known suspendable host call. Calls to async user functions require `await`. For compatibility, older non-async functions may still call legacy suspendable hosts without `await`. Independent concurrent work uses `spawn(name, int)` with an `int`/`void` worker and one integer argument. `join` waits without polling and returns the child exit code; only the parent can join, and a killed/faulted child returns -1. Finished process records are bounded by the existing VM retention policy, so join children promptly. There are no general future values, exception-catching syntax or shared mutable heap between processes. `kill` aborts supported fetch requests and signals registered imports; imports must cooperate with the signal to cancel their own work.

## Browser interoperability

```js
import {compile, createBrowserEnvironment} from 'webc-engine';
const env = createBrowserEnvironment({
    root: document.body,
    jsImports: { double: async (s, {signal}) => Number(s) * 2 }
});
const module = env.load(compile(`
    async int main() { return await js_call_int("double", "21"); }
    string greet(string s) { return "Hello " + s; }
`).bytes);
console.log(await env.invoke(module, 'main')); // 42
console.log(await env.invoke(module, 'greet', ['WebC']));
env.stop();
```

`env.invoke` validates arguments, launches a new VM process and returns a JavaScript Promise with the typed result (or rejects on fault/kill). Any named function in the loaded module can be invoked by trusted host JavaScript. With `bootPage`, named modules are available through `env.moduleNames.get(name).module`. `js_call` returns a string; `js_call_int`, `js_call_bool` and `js_call_void` use explicitly registered JS imports. Typed calls reject incompatible JS values. Arbitrary inline JS remains opt-in. DOM class and checkbox hosts: `dom_class`, `dom_has_class`, `dom_checked`, `dom_set_checked`. `fetch_request(method,url,body)` supports GET/POST/PUT/PATCH/DELETE/HEAD, JSON request bodies for non-GET/HEAD methods, and bounded text responses; browser CORS and CSP apply. HTTP errors fault the WebC process. As before, run trusted WCB only: DOM access is not a security sandbox.

Run `npm run build && npm start` and open `/web/ecosystem.html` to exercise standard libraries, worker joins, WebC-to-JS and JS-to-WebC calls, HTTP and DOM updates together. Other Shufa and x86 demos are unchanged.

## Kipu package ecosystem

```sh
kipu init myapp
kipu add utils file:../utils
kipu build
kipu list
kipu run
```

A `webc.json` manifest:

```json
{
  "name": "myapp",
  "version": "0.1.0",
  "entry": "main.wc",
  "dependencies": { "utils": "1.2.0" },
  "registry": "https://your-registry.example/packages/"
}
```

A library package has a source entry (not necessarily a `main` function) and optional `exports` mapping e.g. `{"math":"src/math.wc"}`. Import with `import "utils";` or `import "utils/math";`. Package-relative sources use `./` or `../`; path traversal outside a package/project and undeclared dependency imports are rejected. Registry dependencies use exact versions, local dependencies use `file:../utils` or a local `.wcpkg` file. The graph is flat by package name: conflicting versions/sources and cyclic dependency graphs fail rather than silently choosing one. Packages do not execute installation scripts.

Commands:

- `kipu init [name]` creates a manifest and hello-world source.
- `kipu add name@1.2.3` or `kipu add name file:../lib` installs and records a dependency.
- `kipu remove name` removes a direct dependency and updates the graph.
- `kipu install` populates the SHA-256 content cache and `webc.lock.json`; `--locked` verifies or restores exactly the locked graph; `--update` explicitly accepts changed registry archives.
- `kipu list` lists locked packages. `kipu build [-o file] [--no-opt]` writes verified WCB; `kipu run` runs portable/headless programs.
- `kipu pack [file]` produces a portable source archive, `.wcpkg`, with manifest and `.wc` text. Portable archives must use exact registry dependency versions.
- `kipu publish <registry-directory>` writes an immutable versioned archive to `name/version.wcpkg` in a static registry directory. Serve that directory over HTTP(S); use `WEBC_REGISTRY` or `registry` in a consumer manifest. There is no hosted registry, account system, signatures or registry search service supplied. SHA-256 locks ensure integrity against the recorded hash, not publisher authentication. Prefer HTTPS for remote registries.

Commit `webc.json` and `webc.lock.json`; `.kipu/cache` can be regenerated when the original package versions are accessible. Local source modifications require a new install to update the lock. Installed code is linked into the application's WCB; no automatic browser downloads of dependencies are needed.
