// Supported community ShenOSKernel releases (Shen-Language/shen-sources, tag
// shen-<version>), each vendored unmodified under kernel/<version>/. To add one,
// add an entry here and run `npm run vendor-kernel <version>` (see README).
// tests and regressions are the counts that release's tests/runme.shen produces.
const kernels = {
  '43.4': {
    commit: 'f34b307b490880eedcfe1f5e5d3cc24ca3d2602e',
    sha256: '15e7972e6bf0cd65d37c2eba85750b8839d2dbadda41027eae0c88e5017a2756',
    tests: 154,
    regressions: 9
  },
  '43.7': {
    commit: '7b1d1305a4acab575cffda344c6048b14b0e37c7',
    sha256: '55911dd95b719aa0eaeff8fbd926fcbbb9cfafab04dc01f6e283750b9461e487',
    tests: 157,
    regressions: 15
  }
};
const defaultKernel = '43.7';

// SHEN_KERNEL selects the release that is compiled into lib/kernel.js
const kernelVersion = process.env.SHEN_KERNEL || defaultKernel;
if (!Object.hasOwn(kernels, kernelVersion)) {
  throw new Error(`unsupported SHEN_KERNEL ${kernelVersion}; supported: ${Object.keys(kernels).join(', ')}`);
}

export default {
  kernels,
  kernelVersion,
  kernelPath:    `kernel/${kernelVersion}`,
  testsPath:     `kernel/${kernelVersion}/tests`,
  klPath:        `kernel/${kernelVersion}/klambda`,
  klExt:         '.kl',
  // Modules of the community ShenOSKernel releases above, booted in this order by
  // scripts/render.js. Every module is a plain list of (defun ...) forms with no
  // top-level side effects, so the order only decides which definition wins when two modules define the same name.
  // All global state (the shen.dict-based *property-vector*, arities, lambda
  // forms, type signatures, *version*, ...) is set up afterwards by
  // init.kl's (shen.initialise), which render.js calls AFTER installing
  // ShenScript's native overrides (lib/overrides.js), so initialisation runs
  // through the native @p / shen.pvar? / put / shen.dict* the type engine and
  // property store need. The precompiled standard library (stlib.kl) is
  // initialised by (stlib.initialise) right after (doc/port-upgrades.md, 41.1).
  //
  // The extension-*.kl files come from the same release. features,
  // expand-dynamic and launcher are booted (the launcher drives bin/shen.js);
  // programmable-pattern-matching, namespaces and type-annotations are opt-in
  // and are not booted (see kernel/<version>/klambda/PROVENANCE.md).
  klFiles: [
    'toplevel',
    'core',
    'sys',
    'dict',
    'sequent',
    'yacc',
    'reader',
    'prolog',
    'track',
    'load',
    'writer',
    'macros',
    'declarations',
    'types',
    't-star',
    'init',
    'extension-features',
    'extension-expand-dynamic',
    'extension-launcher',
    'stlib'
  ],
  // Forms evaluated after the overrides are installed, in order.
  initForms: [
    'shen.initialise',
    'stlib.initialise'
  ]
};
