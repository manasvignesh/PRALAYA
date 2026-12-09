import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pralaya-build-'));
const shimPath = path.join(tmpDir, 'phaser-global-shim.cjs');
fs.writeFileSync(shimPath, 'module.exports = globalThis.Phaser;\n', 'utf8');

try {
  const isWin = process.platform === 'win32';
  const localEsbuild = path.join(root, 'node_modules', '.bin', isWin ? 'esbuild.cmd' : 'esbuild');
  const cmd = fs.existsSync(localEsbuild) ? localEsbuild : isWin ? 'npx.cmd' : 'npx';
  const baseArgs = fs.existsSync(localEsbuild) ? [] : ['--no-install', 'esbuild'];
  execFileSync(
    cmd,
    [
      ...baseArgs,
      'src/main.ts',
      '--bundle',
      '--format=iife',
      '--target=es2020',
      '--outfile=dist/bundle.js',
      `--alias:phaser=${shimPath}`,
    ],
    { cwd: root, stdio: 'inherit', shell: isWin }
  );
  console.log('Built dist/bundle.js successfully.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
