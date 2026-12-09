import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'tests', '.compiled');
fs.mkdirSync(outDir, { recursive: true });

const isWin = process.platform === 'win32';
const localEsbuild = path.join(root, 'node_modules', '.bin', isWin ? 'esbuild.cmd' : 'esbuild');
const cmd = fs.existsSync(localEsbuild) ? localEsbuild : isWin ? 'npx.cmd' : 'npx';
const baseArgs = fs.existsSync(localEsbuild) ? [] : ['--no-install', 'esbuild'];

for (const mod of [
  'gameRules',
  'regionsData',
  'voyageData',
  'weapons',
  'encounters',
  'voiceSystem',
  'voiceScript',
  'cinematics',
  'branding',
  'engine3d/resonanceSystem',
  'engine3d/worldChapters',
]) {
  const flatName = mod.replace('/', '_');
  execFileSync(
    cmd,
    [
      ...baseArgs,
      `src/${mod}.ts`,
      '--bundle',
      '--format=esm',
      '--target=es2022',
      `--outfile=tests/.compiled/${flatName}.mjs`,
    ],
    { cwd: root, stdio: 'inherit', shell: isWin }
  );
}

try {
  execFileSync(process.execPath, ['--test', 'tests/rules.test.mjs'], {
    cwd: root,
    stdio: 'inherit',
  });
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
