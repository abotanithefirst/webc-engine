# WCB v1–v4 binary format

All multibyte integers are little endian. Text = u32 byte count followed by strict UTF-8 bytes. No alignment/padding. Type IDs: 0 void, 1 int, 2 bool, 3 string. The bytecode ABI is experimental and may change in subsequent releases.

| Header field | Type |
|---|---|
| Magic `57 43 42 00` (`WCB\0`) | 4 bytes |
| Version (1, 2, 3 or 4; compiler emits 2, 3 or 4) | u16 |
| Flags (0) | u16 |
| String count | u32 |
| Function count | u32 |
| Entry function index | u32 |

The header is followed by `string count` text records, then `function count` records. Each function record is: name (text), return type (u8), argument count (u8), local count (u16), local type IDs (one u8 each, first argument-count entries are parameter types), code size (u32), code bytes. Functions and strings are indexed from zero. No trailing data allowed.

Each instruction starts with one u8 opcode. Branch operands are absolute byte offsets within the current function, targeting an instruction boundary. Values are pushed/popped on the current frame operand stack. Calls consume arguments in source order and push a return value unless void. Integers use signed 32-bit wrapping arithmetic.

| ID | Opcode | Operands |
|---:|---|---|
| 0 | NOP | — |
| 1 | ICONST | i32 |
| 2 | SCONST | u32 string index |
| 3 | BCONST | u8 (0/1) |
| 4 | LOAD | u16 local index |
| 5 | STORE | u16 local index |
| 6 | POP | — |
| 7–11 | ADD, SUB, MUL, DIV, MOD | — |
| 12–13 | NEG, NOT | — |
| 14–19 | EQ, NE, LT, LE, GT, GE | — |
| 20–21 | JMP, JZ | u32 byte offset |
| 22 | CALL | u16 function index |
| 23 | HOST | u8 host function ID |
| 24–25 | RET, RETV | — |
| 26 | IINC | u16 local index, i32 delta |
| 27 | CONCAT | — |
| 28 | ICONST8 | i8 |
| 29 | IINC8 | u16 local index, i8 delta |
| 30–35 | BAND, BOR, BXOR, SHL, SHR, USHR | — |
| 36 | BNOT | — |

Host ABI IDs, in order from zero: `print`, `print_int`, `str`, `len`, `pid`, `parent`, `spawn`, `send`, `recv`, `poll`, `sleep`, `yield`, `kill`, `alive`, `process_count`, `exit`, `ui_create`, `ui_text`, `ui_on_click`, `ui_remove`, `ui_clear`, `ui_value`, `ui_set_value`, `now`, `storage_get`, `storage_set`. See `src/format.js` for exact signatures.


## v2 host extensions

| ID | Signature |
|---:|---|
| 26 | `int buf_new(int size)` |
| 27 | `int buf_size(int handle)` |
| 28 | `int buf_get8(int handle, int offset)` |
| 29 | `void buf_put8(int handle, int offset, int value)` |
| 30 | `int buf_get16(int handle, int offset)` |
| 31 | `void buf_put16(int handle, int offset, int value)` |
| 32 | `void buf_free(int handle)` |
| 33 | `int asset_size(string name)` — -1 if absent |
| 34 | `int asset_byte(string name, int offset)` |
| 35 | `void asset_copy(string name, int sourceOffset, int handle, int destOffset, int count)` |
| 36 | `string chr(int codeUnit)` |
| 37 | `int ord(string text, int index)` |

Buffers are process-local integer handles, unsigned byte/word reads, truncating writes, little-endian words, bounds-checked. Invalid handles/offsets fault the process. Limits: 8 MiB per buffer, 16 MiB per process, 128 MiB environment buffer total, 256 buffers per process. Assets are copied at launch (up to 16 MiB per launch, 128 MiB total in the environment), immutable, and not accessible across processes. Both are released on process exit or kill. Version 1 binaries cannot use opcodes 30+ or host IDs 26+.


## v3 browser host extensions

The instruction encoding is unchanged. Host IDs 38–61 are appended, in this exact order: `html_set`, `html_get`, `html_append`, `dom_query`, `dom_create`, `dom_append`, `dom_html`, `dom_attr`, `dom_get_attr`, `dom_style`, `dom_event`, `dom_release`, `page_title`, `page_url`, `js_exec`, `js_int`, `js_string`, `js_bool`, `fetch_text`, `dom_count`, `dom_query_at`, `dom_text`, `js_call`, `module_start`. The authoritative typed signatures are in `src/format.js`. v1/v2 loaders must reject newer ABI calls; the v3 loader supports all three versions and enforces the appropriate host/opcode limits. `fetch_text` and `js_call` may suspend the process; a validated return value is pushed when the promise resolves, or the process faults on rejection. No additional bytecode opcode is needed.

In VM-only compact mode, the verifier translates absolute byte branch offsets to dense instruction indices; the original disk encoding remains unchanged. Each instruction is stored in one u8 opcode and two i32 operand arrays. The debug loader retains decoded objects for disassembly.

## v4 host extensions

The instruction and type encodings are unchanged. IDs 62 onward require version 4; the compiler emits v4 only when such a host is referenced.

| ID | Signature |
|---:|---|
| 62 | `bool shufa_available()` |
| 63 | `int shufa_rgba(int, int, int, int)` |
| 64 | `int shufa_create(int, int, int)` |
| 65 | `void shufa_destroy(int)` |
| 66 | `void shufa_clear(int, int)` |
| 67 | `void shufa_pixel(int, int, int, int)` |
| 68 | `void shufa_rect(int, int, int, int, int, int)` |
| 69 | `void shufa_line(int, int, int, int, int, int)` |
| 70 | `void shufa_triangle(int, int, int, int, int, int, int, int)` |
| 71 | `void shufa_circle(int, int, int, int, int)` |
| 72 | `void shufa_present(int)` |
| 73 | `int buf_get32(int, int)` |
| 74 | `void buf_put32(int, int, int)` |
| 75 | `void buf_fill(int, int, int, int)` |
| 76 | `void buf_copy(int, int, int, int, int)` |


## WCB v5 (WebC 0.5)

Version 5 retains the v4 header, function table and instruction encodings. Host IDs 77–97 are appended in order as declared in `src/format.js`; older host IDs remain unchanged. The loader rejects v5 hosts in earlier versions. The compiler emits the minimum host-compatible WCB version. `async` and `await` are source-level checks; calls reuse existing suspension-aware frames, and `task_join` is a v5 scheduler host. The numeric accelerator remains restricted to closed host-free call graphs.
