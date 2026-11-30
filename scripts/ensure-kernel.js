// npm `prepare` hook: render lib/kernel.js when it's missing (fresh checkout,
// or installing this repo as a git dependency) or holds a kernel other than the
// selected one (SHEN_KERNEL, else the default), and no-op otherwise so routine
// `npm install <pkg>` runs stay fast. `npm run build-kernel` re-renders
// unconditionally, and the `prepack` hook does the same so a published tarball
// never ships a stale kernel.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import config from './config.js';
import marker from './marker.js';

const target = new URL('../lib/kernel.js', import.meta.url);

if (fs.existsSync(target) && fs.readFileSync(target, 'utf-8').startsWith(`${marker(config.kernelVersion)}\n`)) {
  console.log(`lib/kernel.js already rendered for ${config.kernelVersion} — skipping (run \`npm run build-kernel\` to re-render)`);
} else {
  execSync('npm run build-kernel', { stdio: 'inherit' });
}
