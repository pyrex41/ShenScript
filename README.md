[![Shen Version](https://img.shields.io/badge/shen-43.7-blue.svg)](https://github.com/Shen-Language)
[![Build Status](https://travis-ci.org/rkoeninger/ShenScript.svg?branch=master)](https://travis-ci.org/rkoeninger/ShenScript)
[![Docs Status](https://readthedocs.org/projects/shenscript/badge/?version=latest)](https://shenscript.readthedocs.io/en/latest/?badge=latest)
[![npm](https://img.shields.io/npm/v/shen-script.svg)](https://www.npmjs.com/package/shen-script)

# Shen for JavaScript

<img src="https://raw.githubusercontent.com/rkoeninger/ShenScript/master/assets/logo.png" align="right">

An implementation of the [Shen Language](http://www.shenlanguage.org) by [Mark Tarver](http://marktarver.com/) for JavaScript. Full documentation can be viewed at [shenscript.readthedocs.io](https://shenscript.readthedocs.io/en/latest/).

## Features

  * Allows integration with arbitrary I/O.
  * Async operations are transparent to written Shen code.
  * Easy interop: JS can be called from Shen, Shen can be called from JS.
  * Production webpack bundle (current local build: \~833 KiB minified, \~113 KiB gzip compressed).

Since `1.1.0-rc.4` the default kernel is community ShenOSKernel 43.7 (tag
`shen-43.7`, commit `7b1d130`), and 43.4 (tag `shen-43.4`, commit `f34b307`), the
kernel of the rc.3 prerelease, remains selectable with `SHEN_KERNEL=43.4`. See
[kernel versions](#kernel-versions). The prerelease carries
the explicit AOT performance profiles for Yggdrasil/Ratatoskr output introduced in 1.1.0-rc.1. See [build contracts and measured profiles](docs/aot-release.md).
Ordinary output keeps dynamic behavior; `--sealed`, `--tail-loops` and
`--adaptive` are deliberate build choices. Adaptive execution can remove
incidental internal microtask yields while preserving actual async suspension
and the public Promise API. Bounded checkpoints retain head-recursion stack
safety. Measure the flags on your application.

## Prerequisites

Requires [Node.js](https://nodejs.org/en/download/) 20+. Also runs on [Bun](https://bun.sh) and [Deno](https://deno.com) 2 via their Node compatibility layers.

Works in most modern browers (Chromium, Firefox, Safari and Edge).

## Installing

**The published npm package [`shen-script`](https://www.npmjs.com/package/shen-script) (0.17.0, upstream) is library-only and stale**: it predates this fork, has no `bin` entry and ships no `bin/shen.js`, so `npm install -g shen-script` cannot produce a command-line Shen — and it carries an older kernel than the ones vendored here.

For a working CLI, install from this repo:

```sh
git clone https://github.com/pyrex41/ShenScript && cd ShenScript
npm install          # installs deps; the prepare hook renders lib/kernel.js
node bin/shen.js --version
```

or as a git dependency (`npm install github:pyrex41/ShenScript`), which also triggers the kernel render and links the `shen-script` bin. The generated `lib/kernel.js` is not checked in; `npm run build-kernel` re-renders it explicitly, and runtime needs `node_modules` present (`bin/shen.js` imports `astring`).

## Building and Testing

First, run `npm install` as you would with any other Node project. Then run the following scripts build and test the project. Each supported community **ShenOSKernel** release is vendored byte-for-byte under `kernel/<version>/`, including its precompiled standard library `klambda/stlib.kl`. See `kernel/<version>/klambda/PROVENANCE.md` for the tag, commit and checksum. Run `npm run build-kernel` to render `lib/kernel.js` from a clean checkout — `npm install`'s `prepare` hook does this automatically when `lib/kernel.js` is missing. Steps after `render-kernel` won't work if the kernel hasn't been rendered.

| Script                   | Description                                                                                              |
|:-------------------------|:---------------------------------------------------------------------------------------------------------|
| `test-backend`           | Runs `mocha` tests for the basic environment and compiler.                                              |
| `verify-kernel`          | Checks every vendored kernel against its `kernel/<version>/SHA256SUMS` (including filenames with spaces).                                 |
| `vendor-kernel`          | Re-downloads the pinned kernel archives (all, or the versions given as arguments), authenticates each by SHA-256, and refreshes `kernel/<version>/` and its checksum manifests. |
| `render-kernel`          | Translates the kernel sources to JavaScript at `lib/kernel.js`.                                         |
| `build-kernel`           | Runs `render-kernel` — the full build from a clean checkout.                                             |
| `test-kernel`            | Runs the certification test suite that comes with the Shen kernel.                                      |
| `test-benchmarks` | Runs the 29 upstream benchmark registration/result checks without timed loops. |
| `test-kernel-extensions` | Runs the kernel's extension test suite (features, pattern matching, type annotations, source forms, namespaces). |
| `test-frontend`          | Runs `mocha` tests for helper and interop functions.                                                    |
| `bundle-dev`    | Applies babel transforms and webpack's into web-deployable bundle.                                                |
| `bundle`        | Builds bundle in production mode.                                                                                 |
| `bundle-min`    | Builds minified production bundle.                                                                                |
| `bundles`       | Generates all bundles.                                                                                            |
| `lint`          | If you make changes, run `lint` to check adherence to style and code quality.                                     |

## Kernel versions

| Kernel | Selected by |
|:--|:--|
| 43.7 | default |
| 43.4 | `SHEN_KERNEL=43.4` |

The kernel is compiled into `lib/kernel.js`, so `SHEN_KERNEL` is a build variable:

```sh
SHEN_KERNEL=43.4 npm run build-kernel
SHEN_KERNEL=43.4 npm run test-kernel
node bin/shen.js eval -e "(version)"     # reports the kernel that was built
```

Keep it set for the test scripts, which read that release's tests and check that
the built kernel matches, and for `npm install`, `npm pack` and `npm publish`,
whose hooks render the selected (otherwise the default) kernel. An unknown
version is an error that lists the supported ones. `yggdrasil-build` compiles the
kernel slice it is given and does not depend on this selection.

To add a release:

1. Add its commit, archive SHA-256 and test counts to `kernels` in `scripts/config.js` (and change `defaultKernel` if it becomes the default).
2. Run `npm run vendor-kernel <version>` and write `kernel/<version>/klambda/PROVENANCE.md`, then vendor once more so the manifests cover it.
3. Compare its `klambda/` with the previous release and check every changed definition against `lib/overrides.js` and the compiler. Where releases differ, detect the feature in the loaded kernel, not the version string.
4. Add it to the CI matrices and to the versions `bin/yggdrasil-build.js` certifies.

## Running

### Demo Page

Run `npm start` to start webpack watch or `npm run bundle-dev` to do a one-time build.

If you open `index.html` in your browser a basic webpage will load, and when ready, it will display the load time. (The production webpack bundle does not automatically create a Shen environment and does not log anything.) `index.html` should be viewable without hosting in a web server, but you will not be able to use the `load` function to load additional Shen code if opened from a relative `file://` path. `http-server` is adequate for hosting in a web server.

If you open the JavaScript console in the developer tools, it is possible to access to the `$` global object and execute commands:

```javascript
$.exec("(+ 1 1)").then(console.log);
```

Chaining the `then` call is necessary because `exec` will return a `Promise`. For more information refer to the [documentation](https://shenscript.readthedocs.io/en/latest/interop.html).

### REPL

Run `npm run repl` (or `node bin/shen.js repl`) to run a command-line REPL. It should have the same behavior as the `shen-cl` REPL. `node.` functions will be available. Run `(node.exit)` to exit the REPL.

The CLI passes its arguments to the kernel's `launcher` extension, so the standard launcher commands work: `node bin/shen.js repl`, `node bin/shen.js eval -e "(+ 1 1)"`, `node bin/shen.js script file.shen`, etc. The CLI also runs under `bun bin/shen.js` and `deno run -A bin/shen.js`.

### Yggdrasil (tree-shaken standalone programs)

ShenScript is a stage-2 target for [Yggdrasil](https://github.com/pyrex41/yggdrasil), the Shen tree-shaker. Given a stage-1 output directory (shaken `kernel.kl` + user `.kl` files + `yggdrasil.manifest.txt`):

```
node bin/yggdrasil-build.js <shaken-dir> <out.js> [--linked]
```

The default mode emits one self-contained ES module (~120KB for the fib demo, no dependencies) that runs on Node 20+, Bun and Deno. `--linked` emits a small artifact that imports from this checkout and is the only mode supporting `needs-eval=true` programs.

The stage-2 builder also accepts `--module` to export an initialized Node/Bun/Deno
module with the caller API (including with `--linked`):

```sh
node bin/yggdrasil-build.js SHAKE app.mjs --module
```

```js
import shen from './app.mjs';
const result = await shen.caller('application-entry')(input);
```

The [AOT benchmark guide](benchmarks/aot/README.md) records artifact generation,
source provenance, full result validation and paired measurement commands.

## Current performance investigation

The source-bound 43.1 refresh and Chez-guided runtime experiment are recorded
in [the performance report](docs/performance-43.1.md). Current measurements are
separate from the historical timings below. The follow-up
[macro-walking experiment](docs/performance-macro-walk.md) reduced instrumented
Promise resources but did not qualify an end-to-end speedup; it is not enabled.
The [async boundary profile](docs/performance-async-boundaries.md) identifies
unconditional async wrappers as the next measured target; compiler defaults
remain unchanged.
The opt-in [continuation prototype](docs/performance-continuation.md) shows a
parser improvement in busy-host paired trials, with JS scheduling compatibility
still open.
The next work is sequenced in the [AOT performance plan](docs/aot-performance-plan.md),
with emitted Yggdrasil applications as the primary target.

## Historical benchmarks

Measured 2026-06-12 on an Apple M4 (macOS 26.5.1) with Node v25.4.0, Bun 1.3.14, Deno 2.8.3, after the call-path optimizations that landed the same day (arity-specialized wrappers; plain async wrappers; maybe-await call sites, sync demotion and let flattening — see the git log). All three runtimes pass every suite.

**Test suites** (full eval-capable backend):

| Suite | Node | Deno | Bun |
|:--|--:|--:|--:|
| `test-kernel` (kernel certification tests: 157 on 43.7, 154 on 43.4) | not re-measured | not re-measured | not re-measured |
| `test-kernel-extensions` (8 tests) | 0.4 s | 0.5 s | 0.7 s |

Before those optimizations the kernel suite ran 19.0 s / 18.4 s / 50.1 s (Bun 1.3.6) on the same machine — roughly 2× faster on Node/Deno and 2.5× on Bun. For reference, shen-lua under LuaJIT runs the equivalent certification suite in ~6 s.

**Standalone Yggdrasil artifacts** (AOT-compiled, eval-stripped; median of repeated runs, including process spawn; LuaJIT column is Yggdrasil's shen-lua target on the same shaken input, for reference):

| Workload | Node | Deno | Bun | LuaJIT |
|:--|--:|--:|--:|--:|
| fib 20 (≈ pure startup + boot) | 112 ms | 56 ms | 50 ms | 27 ms |
| fib 32 (~2.1M recursive calls) | 161 ms | 110 ms | 113 ms | 89 ms |

The self-contained JS artifact is ~140 KB vs ~640 KB for the Lua one.

Two notes on the spread:

- Shen-level calls go through wrappers that support currying. These used to be variadic `(...args)` functions — a pattern JavaScriptCore pays for far more heavily than V8 — and async wrappers added a second promise layer per call. Wrappers are now arity-specialized plain functions, and compiled call sites only `await` when the callee actually returned a Promise (most kernel functions now compile to plain sync functions). That work is what produced the suite numbers above.
- The remaining Bun-vs-Node/Deno suite gap is engine-level: JSC's per-async-frame and promise-allocation throughput trails V8 on this workload (confirmed by Bun's own profiling in [oven-sh/bun#32208](https://github.com/oven-sh/bun/issues/32208), filed from this codebase). Bun's startup and sync-path performance are excellent — it's the fastest runtime here for the eval-stripped AOT artifacts.
## Optional Nix environment

Nix is optional; the normal ShenScript build and launcher commands continue to work
with tools installed by any method. For a pinned development toolchain:

```sh
nix develop
```

The flake also exports `packages.toolchain` for composition by
[Bifrost](https://github.com/pyrex41/bifrost):

```sh
nix shell .#toolchain
```

If direnv is installed, `direnv allow` opts this checkout into the same dev
shell automatically. Nothing activates until that explicit authorization, and
Nix is never required at runtime.

## Reviewing a kernel with Bifrost

Run these optional maintainer commands from the repository root with the
standard Bifrost CLI, shen-compose 0.4.0, and two verified upstream source
trees. Set PREVIOUS to the baseline (for example 43.7) and CANDIDATE
to the new release. No kernel version is encoded in the profile.

```sh
bifrost kernel review --previous "$PREVIOUS" --kernel "$CANDIDATE" .
out=$(mktemp -d)
bifrost kernel compose --kernel "$CANDIDATE" --out "$out" .
bifrost kernel check --kernel "$CANDIDATE" --out "$out" .
```

The [upgrade layer](port/bifrost/upgrade.shen)
anchors checks to **symbol?**, **put**, **get**.
Check symbol recognition and the JavaScript property store in `lib/overrides.js`. Review flagged definitions before accepting an upgrade.
The generated `$out/ShenScript/sys.shen` contains only the added checks.
Load it in a fresh session of the rebuilt port and require a successful exit and
`BIFROST-PASS ShenScript` followed by the expected runtime version.
To enforce both checks automatically, add `--runner ./shen --runner-arg script`
before the final dot in the check command for a launcher using `shen script FILE`.
Adjust the executable and arguments to match your launcher.
Composition alone does not switch the bundled kernel or certify the port.

## Bifrost upgrade adapter

Use a clean committed checkout and a Bifrost CLI with `kernel upgrade`.
The [adapter](bifrost-upgrade.json) runs in a separate clone.
Supply SHEN_RELEASE_COMMIT, SHEN_SUITE_COUNTS and SHEN_REGRESSION_COUNT. npm ci installs the locked packages. The adapter verifies the vendored files and runs kernel and extension tests.

Set VERSION and SHA256 from the trusted upstream release. Commit values are
full upstream Git IDs. Suite counts are reviewed totals for the selected
release. SHEN_SUITE_COUNTS is a quoted pair of kernel and extension counts.

```sh
bifrost kernel upgrade "$VERSION" --sha256 "$SHA256" --execute \
  --out "$(mktemp -d)/candidate" .
```

Inspect the staged diff under the reported clone path. Only add `--pr`
when the local Git and gh accounts should publish the passing change.
