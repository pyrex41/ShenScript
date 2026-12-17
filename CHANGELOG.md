# Fork changelog

## Unreleased

## 1.1.0-rc.6

- Bifrost 0.12 can now stage a verified Shen kernel in a disposable clone, build and certify it, and run the port’s composed runtime probe. Successful upgrades advance the review baseline. Rechecking an installed release requires a clean diff. Use shen-compose 0.4.0. This release preserves the current kernel selection.
- CI discovers vendored kernels for Node, Bun and Deno.

## 1.1.0-rc.5

- Adds an optional Bifrost kernel composition profile with port-specific upgrade checks. Use Bifrost v0.11.0 and shen-compose 0.4.0. Kernel defaults and supported versions are unchanged. Reference checks do not certify native 43.9 support.

## 1.1.0-rc.4 — prerelease

- Add community ShenOSKernel 43.7 (tag `shen-43.7`, commit
  `7b1d1305a4acab575cffda344c6048b14b0e37c7`, archive sha256 `55911dd9...e487`) as
  the default kernel, keeping 43.4 selectable with the `SHEN_KERNEL` build
  variable. Each release is vendored unmodified under `kernel/<version>/`
  (previously `kernel/`). 43.7 brings the 43.5 dictionary and macro-expansion
  fixes and namespace exports, the 43.6 pattern-matching fix, and the 43.7 stlib
  exports with `read-data` and `eval-data`. The native dictionary keeps its
  insertion-order traversal on both.
- `yggdrasil-build` certifies 43.1 through 43.4 and 43.7 and still only warns on
  other kernel versions. It now **fails** on a `manifest-version` other than 2, 3
  or 4 (previously a warning; 3 was reported as unknown).
- `test-kernel` runs the selected release's whole `tests/runme.shen`, including
  the regression files, and CI runs on both kernels. Historical performance
  records below and under `docs/` were not re-measured on 43.7.

## 1.1.0-rc.3 — prerelease

- Move the vendored kernel to the community ShenOSKernel 43.4 release (tag
  `shen-43.4`, commit `f34b307b490880eedcfe1f5e5d3cc24ca3d2602e`, archive sha256
  `15e7972e...a2756`), vendored unmodified by `scripts/vendor.js`; kernel and
  `stlib.kl` are regenerated together. `yggdrasil-build` accepts 43.1 through
  43.4 manifests. Historical performance records below and under `docs/` were
  not re-measured on 43.4.

## 1.1.0-rc.2 — prerelease

- Move the vendored kernel to the community ShenOSKernel 43.2 release (tag
  `shen-43.2`, commit `e6947f507ebc`, archive sha256 `23c71508...417f32`),
  vendored unmodified by `scripts/vendor.js`. `yggdrasil-build` accepts 43.1 and
  43.2 manifests. Historical performance records below and under `docs/` remain
  measurements of the 43.1/ec16a9f kernel, including the AOT application
  results attached to 1.1.0-rc.1; they were not re-measured on 43.2.

## 1.1.0-rc.1 — prerelease

- Authenticate Yggdrasil application artifacts against community ShenOSKernel
  43.1/ec16a9f, including PR 117, and retain complete result validation and
  separate startup/persistent measurements on Node and Bun.
- Add `--module` exports and correct the production package dependencies/files
  required by the stage-2 CLI.
- Add optional `--analyze` reports and `--sealed` binding guards. Selected
  exact-arity non-tail calls use private workers; `--no-direct` provides the
  sealing-only control.
- Add optional `--tail-loops` for synchronous, closure-free self-tail recursion.
- Add explicit `--adaptive` conditional continuations. Public async functions
  retain Promise/arity/error behavior; internal incidental microtask yields may
  disappear, and bounded checkpoints retain head-recursion stack safety.
  Actual asynchronous suspension is preserved. Unsupported JS-inline
  cases and oversized bodies retain their native async conventions.
- Retain the rejected generator experiment, independent pass measurements,
  mutation/interop controls, and full-kernel adaptive qualification.

Ordinary builds retain dynamic calling behavior. Consult
[the release report](docs/aot-release.md) before choosing an optimized profile.
Distribution uses the GitHub prerelease archive on the pyrex41 fork. npm
registry publication is separate.

The complete 154-test certification suite is distinct from the AOT application
benchmarks. Three fresh serial samples on the shared host measured ordinary
suite wall medians of 5.82 s on Node and 7.33 s on Bun; the full adaptive kernel
measured 7.65/8.41 s. This release makes no full-suite adaptive speedup claim.
