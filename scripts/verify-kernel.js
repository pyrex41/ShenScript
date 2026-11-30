import crypto from 'node:crypto';
import fs from 'node:fs';
import config from './config.js';

let failed = 0;

for (const version of Object.keys(config.kernels)) {
  const kernelPath = `kernel/${version}`;
  const sums = fs.readFileSync(`${kernelPath}/SHA256SUMS`, 'utf-8')
    .split('\n')
    .filter(line => line.trim().length > 0)
    .map(line => {
      const match = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
      if (!match) throw new Error(`Invalid checksum line: ${line}`);
      return match.slice(1);
    });

  for (const [expected, file] of sums) {
    const actual = crypto.createHash('sha256').update(fs.readFileSync(`${kernelPath}/${file}`)).digest('hex');
    if (actual !== expected) {
      console.error(`MISMATCH: ${kernelPath}/${file}\n  expected ${expected}\n  actual   ${actual}`);
      failed++;
    }
  }

  console.log(`${sums.length} kernel files checked against ${kernelPath}/SHA256SUMS.`);
}

if (failed > 0) {
  console.error(`${failed} files failed verification.`);
  process.exit(1);
}
