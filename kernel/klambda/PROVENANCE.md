# Provenance

The runtime kernel is the unmodified community Shen 43.7 release,
`Shen-Language/shen-sources` tag `shen-43.7` (tag object
`4112f674b3d22a962324564b512bfcc2f9ee90ae`, commit
`7b1d1305a4acab575cffda344c6048b14b0e37c7`). No port edits are made to KL.

- Asset: `ShenOSKernel-43.7.tar.gz`, from
  `https://github.com/Shen-Language/shen-sources/releases/download/shen-43.7/ShenOSKernel-43.7.tar.gz`.
- SHA-256: `55911dd95b719aa0eaeff8fbd926fcbbb9cfafab04dc01f6e283750b9461e487`.

## Definition changes against 43.4

Ignoring renumbered generated names:

- `dict.kl`: new `shen.dict-index`; `shen.dict->`, `shen.<-dict` and
  `shen.dict-rm` use it. `lib/overrides.js` replaces the dictionary with a
  native Map-backed store, so the new bucket mapping is never reached and
  traversal stays in insertion order.
- `macros.kl`: `shen.process-let` and `shen.process-assoc` nest all arguments in
  one pass. The native `macroexpand` calls these unchanged.
- `init.kl`: `shen.initialise-environment` changes only `*version*`.
- `stlib.kl`: adds `read-data`, `eval-data` and their four `file.*` helpers;
  `stlib.initialise-environment`, `-arities`, `-types`, `-sources` and `-final`
  register them and the S43 export set.
- `extension-namespaces.kl` and `extension-programmable-pattern-matching.kl`
  changed (exports/imports/shadow; list patterns inside custom patterns). This
  port does not boot either extension.

This port overrides none of the changed functions except the three dictionary
operations above.

`scripts/vendor.js` reproduces this tree and regenerates full-tree
`kernel/SHA256SUMS` and `kernel/klambda/SHA256SUMS`. The port-added provenance
and checksum manifests are the only local additions to the resulting tree.
The precompiled standard library and all 23 KL modules come from the same
unmodified release. Character streams use the public 43.1 API. The historical
Tarver/Common Lisp compiler remains in pre-42.2 history and is not restored.
