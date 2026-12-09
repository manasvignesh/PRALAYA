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

// Always populate lean Cloudflare static asset directory (deploy-web/) cleanly alongside dist/bundle.js
const outDir = path.join(root, 'deploy-web');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(path.join(root, 'index.html'), path.join(outDir, 'index.html'));
if (fs.existsSync(path.join(root, 'manifest.webmanifest'))) {
  fs.copyFileSync(path.join(root, 'manifest.webmanifest'), path.join(outDir, 'manifest.webmanifest'));
}
fs.mkdirSync(path.join(outDir, 'dist'), { recursive: true });
fs.copyFileSync(path.join(root, 'dist', 'bundle.js'), path.join(outDir, 'dist', 'bundle.js'));
fs.mkdirSync(path.join(outDir, 'vendor'), { recursive: true });
fs.copyFileSync(path.join(root, 'vendor', 'phaser.min.js'), path.join(outDir, 'vendor', 'phaser.min.js'));
fs.cpSync(path.join(root, 'assets'), path.join(outDir, 'assets'), { recursive: true });

const headersContent = `/index.html
  Cache-Control: no-cache

/manifest.webmanifest
  Content-Type: application/manifest+json; charset=utf-8
  Cache-Control: no-cache

/dist/*
  Cache-Control: public, max-age=3600

/assets/*
  Cache-Control: public, max-age=604800
`;
fs.writeFileSync(path.join(outDir, '_headers'), headersContent, 'utf8');
console.log('Updated Cloudflare static directory deploy-web/ cleanly.');
