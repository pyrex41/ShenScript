import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const fixtures = [
  { name: 'fib',      expected: 'fib 20 = 6765\n' },
  { name: 'prolog',   expected: 'mary likes chocolate: true\n' },
  // metaeval shakes to needs-eval=true: self-contained mode must refuse
  // it, --linked mode must run it (eval-kl via the imported compiler).
  { name: 'metaeval', expected: 'eval list: 42\neval define: 42\neval string: 42\n', linked: true }
];

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yggdrasil-'));
let failed = false;

for (const { name, expected, linked } of fixtures) {
  const fixture = path.join(root, 'test/yggdrasil/fixtures', name);
  const outFile = path.join(outDir, `${name}.js`);

  if (linked) {
    console.log(`- building ${name} (self-contained, expecting refusal)...`);
    let refused = false;
    try {
      execFileSync(process.execPath, [path.join(root, 'bin/yggdrasil-build.js'), fixture, outFile], { stdio: 'pipe' });
    } catch {
      refused = true;
    }
    if (refused) {
      console.log('  ok - self-contained build refused needs-eval=true');
    } else {
      console.error('  FAIL - self-contained build accepted needs-eval=true');
      failed = true;
    }
  }

  const mode = linked ? 'linked' : 'self-contained';
  console.log(`- building ${name} (${mode})...`);
  const buildArgs = [path.join(root, 'bin/yggdrasil-build.js'), fixture, outFile];
  if (linked) buildArgs.push('--linked');
  execFileSync(process.execPath, buildArgs, { stdio: 'inherit' });

  const start = Date.now();
  const output = execFileSync(process.execPath, [outFile], { encoding: 'utf-8' });
  const duration = Date.now() - start;

  if (output === expected) {
    console.log(`  ok - ${JSON.stringify(expected.trim())} in ${duration}ms (incl. process spawn)`);
  } else {
    console.error(`  FAIL - expected ${JSON.stringify(expected)}, got ${JSON.stringify(output)}`);
    failed = true;
  }
}

// ShenOSKernel 43.x emits manifest version 4. Keep the stage-2 builder's
// compatibility contract explicit: certified manifests (43.1 through 43.4, 43.7) are
// accepted without a stale-version warning, other kernel versions only warn, and
// unknown manifest versions are rejected.
{
  const source = path.join(root, 'test/yggdrasil/fixtures/fib');
  const compatDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yggdrasil-manifest-'));
  fs.cpSync(source, compatDir, { recursive: true });
  const manifestPath = path.join(compatDir, 'yggdrasil.manifest.txt');
  const base = fs.readFileSync(manifestPath, 'utf8');
  const manifestFor = (format, kernel) => base
    .replace('manifest-version=2', `manifest-version=${format}`)
    .replace('kernel-version=42', `kernel-version=${kernel}`);
  const build = (name, text) => {
    fs.writeFileSync(manifestPath, text);
    const out = path.join(outDir, `manifest-${name}.js`);
    const result = spawnSync(process.execPath,
      [path.join(root, 'bin/yggdrasil-build.js'), compatDir, out],
      { encoding: 'utf8' });
    return { ...result, built: fs.existsSync(out) };
  };
  const supported = [
    ...['43.1', '43.2', '43.3', '43.4', '43.7'].map(v => [4, v]),
    [3, '43.4'],
    [3, '43.7']
  ];
  for (const [format, version] of supported) {
    const compat = build(`${format}-${version}`, manifestFor(format, version));
    if (compat.status !== 0 || compat.stderr || !compat.built) {
      console.error(`  FAIL - Shen ${version} / manifest ${format} emitted a compatibility warning or failed: ${JSON.stringify(compat.stderr)}`);
      failed = true;
    } else {
      console.log(`  ok - Shen ${version} / manifest ${format} accepted without compatibility warnings`);
    }
  }

  for (const version of ['43.5', '43.6', '99']) {
    const other = build(`other-kernel-${version}`, manifestFor(4, version));
    if (other.status !== 0 || !other.stderr.includes('kernel-version') || !other.built) {
      console.error(`  FAIL - uncertified kernel ${version} should only warn: ${JSON.stringify(other.stderr)}`);
      failed = true;
    } else {
      console.log(`  ok - uncertified kernel ${version} warns and still builds`);
    }
  }

  for (const [name, text] of [
    ['unknown-format', manifestFor(9, '43.7')],
    ['missing-format', manifestFor(4, '43.7').replace('manifest-version=4\n', '')]
  ]) {
    const rejected = build(name, text);
    if (rejected.status === 0 || !rejected.stderr.includes('manifest-version') || rejected.built) {
      console.error(`  FAIL - ${name} manifest was not rejected: ${JSON.stringify(rejected.stderr)}`);
      failed = true;
    } else {
      console.log(`  ok - ${name} manifest rejected`);
    }
  }

  // SHEN_KERNEL selects the kernel built into lib/kernel.js; the builder
  // compiles the slice it is given and must not care.
  fs.writeFileSync(manifestPath, manifestFor(4, '43.7'));
  const selectedOut = path.join(outDir, 'manifest-unknown-selection.js');
  const selected = spawnSync(process.execPath,
    [path.join(root, 'bin/yggdrasil-build.js'), compatDir, selectedOut],
    { encoding: 'utf8', env: { ...process.env, SHEN_KERNEL: '99' } });
  if (selected.status !== 0 || !fs.existsSync(selectedOut)) {
    console.error(`  FAIL - builder depends on SHEN_KERNEL: ${JSON.stringify(selected.stderr)}`);
    failed = true;
  } else {
    console.log('  ok - builder ignores SHEN_KERNEL');
  }
  fs.rmSync(compatDir, { recursive: true, force: true });
}

// --- --web target: a browser-safe module that boots and exports the env ---
// The output must carry no node built-ins, and importing it must both run the
// program's top-level forms (fib prints via console) and expose callable Shen
// functions with JS<->Shen marshalling through the exported `$`.
{
  const name = 'fib';
  const fixture = path.join(root, 'test/yggdrasil/fixtures', name);
  // .mjs so it's imported as ESM irrespective of the temp dir's package scope.
  const outFile = path.join(outDir, `${name}.web.mjs`);
  console.log(`- building ${name} (--web)...`);
  execFileSync(process.execPath, [path.join(root, 'bin/yggdrasil-build.js'), fixture, outFile, '--web'], { stdio: 'inherit' });

  const src = fs.readFileSync(outFile, 'utf-8');
  const leaks = ['node:fs', 'streams.node', 'process.', 'import fs'].filter(t => src.includes(t));
  if (leaks.length === 0) {
    console.log('  ok - browser-safe (no node built-ins)');
  } else {
    console.error(`  FAIL - web output leaked node-isms: ${leaks.join(', ')}`);
    failed = true;
  }

  // Import boots the runtime and runs the top-level forms (prints "fib 20 …");
  // assert the exported env exposes a working caller with number marshalling.
  const $ = (await import(pathToFileURL(outFile).href)).default;
  const got = $.caller('fib')(10);
  if (got === 55) {
    console.log('  ok - caller("fib")(10) === 55 via exported $');
  } else {
    console.error(`  FAIL - caller fib(10): expected 55, got ${JSON.stringify(got)}`);
    failed = true;
  }
}

// --web must refuse --linked (it is always self-contained).
{
  let refused = false;
  try {
    execFileSync(process.execPath,
      [path.join(root, 'bin/yggdrasil-build.js'), path.join(root, 'test/yggdrasil/fixtures/fib'), path.join(outDir, 'x.js'), '--web', '--linked'],
      { stdio: 'pipe' });
  } catch { refused = true; }
  console.log(refused ? '  ok - --web --linked refused' : '  FAIL - --web --linked was accepted');
  if (!refused) failed = true;
}

// Module artifacts await initialization, expose callers and retain rebinding.
for (const linked of [false, true]) {
  const file = path.join(outDir, linked ? 'module-linked.mjs' : 'module.mjs');
  execFileSync(process.execPath, [path.join(root, 'bin/yggdrasil-build.js'),
    path.join(root, 'test/yggdrasil/fixtures/fib'), file, '--module', ...(linked ? ['--linked'] : [])]);
  const code = `import $ from ${JSON.stringify(pathToFileURL(file).href)};
    const call = $.caller('fib');
    if (await call(10) !== 55) throw new Error('module caller result');
    $.defun('fib', x => x + 1000);
    if (await call(10) !== 1010) throw new Error('module rebinding');
    console.log('MODULE_PASS');`;
  const result = execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' });
  if (result !== 'fib 20 = 6765\nMODULE_PASS\n') {
    console.error('  FAIL - module initialization/caller ordering'); failed = true;
  } else console.log('  ok - initialized module API' + (linked ? ' (linked)' : ' (self-contained)'));
}

fs.rmSync(outDir, { recursive: true, force: true });

if (failed) {
  process.exit(1);
}
