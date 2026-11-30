// Vendor the unmodified community ShenOSKernel releases listed in config.js
// (Shen-Language/shen-sources) into kernel/<version>/: all of them, or only the
// versions named on the command line. Each download is authenticated before
// that directory changes. Preserve port provenance; regenerate KL and full-tree
// verification manifests.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import config from './config.js';
import { formatGrid } from './utils.js';

const { kernels } = config;
const preserved = ['PROVENANCE.md'];

const vendor = async version => {
  if (!Object.hasOwn(kernels, version)) {
    throw new Error(`unsupported kernel ${version}; supported: ${Object.keys(kernels).join(', ')}`);
  }

  const kernelPath = `kernel/${version}`;
  const klPath = `${kernelPath}/klambda`;
  const folderName  = `ShenOSKernel-${version}`;
  const archiveName = `${folderName}.tar.gz`;
  const archiveUrl  = `https://github.com/Shen-Language/shen-sources/releases/download/shen-${version}/${archiveName}`;
  const response = await fetch(archiveUrl, { signal: AbortSignal.timeout(90000) });

  if (!response.ok) {
    throw new Error(`Failed to download ${archiveUrl}: ${response.status}`);
  }

  const data = Buffer.from(await response.arrayBuffer());
  const actualSha = crypto.createHash('sha256').update(data).digest('hex');

  if (actualSha !== kernels[version].sha256) {
    throw new Error(`Archive SHA-256 mismatch for ${version}:\n  expected ${kernels[version].sha256}\n  actual   ${actualSha}`);
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shen-vendor-'));
  const archivePath = path.join(workDir, archiveName);
  fs.writeFileSync(archivePath, data);
  execFileSync('tar', ['-xzf', archivePath, '-C', workDir]);

  for (const file of preserved) {
    if (fs.existsSync(`${klPath}/${file}`)) {
      fs.copyFileSync(`${klPath}/${file}`, path.join(workDir, folderName, 'klambda', file));
    }
  }

  fs.rmSync(kernelPath, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(kernelPath), { recursive: true });
  fs.cpSync(path.join(workDir, folderName), kernelPath, { recursive: true });
  const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const klFiles = fs.readdirSync(klPath).filter(f => f.endsWith('.kl')).sort();
  fs.writeFileSync(`${klPath}/SHA256SUMS`, klFiles.map(f => `${hash(`${klPath}/${f}`)}  ${f}\n`).join(''));
  const filesIn = (directory, prefix = '') => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(prefix, entry.name);
    return entry.isDirectory() ? filesIn(path.join(directory, entry.name), relative) : [relative];
  });
  const files = filesIn(kernelPath).filter(f => f !== 'SHA256SUMS').sort();
  fs.writeFileSync(`${kernelPath}/SHA256SUMS`, files.map(f => `${hash(path.join(kernelPath, f))}  ${f}\n`).join(''));
  fs.rmSync(workDir, { recursive: true, force: true });
  return formatGrid([`Shen ${version}`, `${data.length} bytes`, `sha256 verified`]);
};

(async () => {
  const requested = process.argv.slice(2);
  for (const version of requested.length > 0 ? requested : Object.keys(kernels)) {
    console.log(await vendor(version));
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
