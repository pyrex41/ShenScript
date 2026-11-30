import fs from 'node:fs';
import config from './config.js';
import { parseFile, parseForm } from './parse-kl.js';
import { flatMap } from '../lib/utils.js';

const { klPath, klFiles, klExt } = config;

const parseFiles = files => flatMap(files, file => parseFile(fs.readFileSync(`${klPath}/${file}${klExt}`, 'utf-8')));
// All kernel modules, in boot order (scripts/config.js).
const parseKernel = () => parseFiles(klFiles);

export { parseFile, parseForm, parseFiles, parseKernel };
