import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'deploy-web');

// 1. Build fresh production JS bundle
execFileSync(process.execPath, [path.join(root, 'scripts', 'build.mjs')], { cwd: root, stdio: 'inherit' });

// 2. Populate clean Cloudflare Pages / Workers static bundle without desktop EXEs, APKs, Android, or .d.ts files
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

// 3. Cloudflare Pages _headers for audio byte-range caching & clean MIME types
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

// 4. Verify Cloudflare 25 MiB per-file limit
let fileCount = 0;
let totalBytes = 0;
let maxBytes = 0;
let maxName = '';
const stack = [outDir];
while (stack.length > 0) {
  const cur = stack.pop();
  for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
    const full = path.join(cur, entry.name);
    if (entry.isDirectory()) {
      stack.push(full);
    } else {
      const sz = fs.statSync(full).size;
      fileCount += 1;
      totalBytes += sz;
      if (sz > maxBytes) {
        maxBytes = sz;
        maxName = path.relative(outDir, full);
      }
      if (sz > 25 * 1024 * 1024) {
        throw new Error(`File exceeds Cloudflare 25 MiB limit: ${full}`);
      }
    }
  }
}

console.log(
  `Prepared Cloudflare web bundle in deploy-web/ (${fileCount} files, ${(totalBytes / (1024 * 1024)).toFixed(2)} MB total, largest: ${maxName} at ${(maxBytes / (1024 * 1024)).toFixed(2)} MB)`
);
