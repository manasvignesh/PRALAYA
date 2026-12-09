import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const wwwDir = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'www');
const resDir = path.join(root, 'android', 'app', 'src', 'main', 'res');
const releaseDir = path.join(root, 'release');

// 1. Rebuild bundle first
execFileSync(process.execPath, [path.join(root, 'scripts', 'build.mjs')], { cwd: root, stdio: 'inherit' });

// 2. Sync offline web payload cleanly into android/app/src/main/assets/www (omitting phaser.d.ts)
fs.rmSync(wwwDir, { recursive: true, force: true });
fs.mkdirSync(wwwDir, { recursive: true });
fs.copyFileSync(path.join(root, 'index.html'), path.join(wwwDir, 'index.html'));
if (fs.existsSync(path.join(root, 'manifest.webmanifest'))) {
  fs.copyFileSync(path.join(root, 'manifest.webmanifest'), path.join(wwwDir, 'manifest.webmanifest'));
}
fs.cpSync(path.join(root, 'dist'), path.join(wwwDir, 'dist'), { recursive: true });
fs.mkdirSync(path.join(wwwDir, 'vendor'), { recursive: true });
fs.copyFileSync(path.join(root, 'vendor', 'phaser.min.js'), path.join(wwwDir, 'vendor', 'phaser.min.js'));
fs.cpSync(path.join(root, 'assets'), path.join(wwwDir, 'assets'), { recursive: true });

// 3. Ensure Android mipmap launcher icons exist
const mipmaps = [
  ['mipmap-mdpi', 48],
  ['mipmap-hdpi', 72],
  ['mipmap-xhdpi', 96],
  ['mipmap-xxhdpi', 144],
  ['mipmap-xxxhdpi', 192],
];
for (const [folder, size] of mipmaps) {
  const dir = path.join(resDir, folder);
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, 'ic_launcher.png');
  if (fs.existsSync(path.join(root, 'build', 'icon.png'))) {
    execSync(`ffmpeg -y -v error -i build/icon.png -vf scale=${size}:${size}:flags=lanczos "${dest}"`);
  }
}

// 4. Generate release keystore if missing (stays gitignored, signed cleanly for sideloading/testing)
const ksPath = path.join(root, 'android', 'pralaya-release.jks');
const javaHome = fs.existsSync('C:\\Program Files\\Android\\Android Studio1\\jbr\\bin\\java.exe')
  ? 'C:\\Program Files\\Android\\Android Studio1\\jbr'
  : process.env.JAVA_HOME;
const keytool = path.join(javaHome, 'bin', 'keytool.exe');
if (!fs.existsSync(ksPath) && fs.existsSync(keytool)) {
  execFileSync(
    keytool,
    [
      '-genkeypair',
      '-v',
      '-keystore',
      ksPath,
      '-alias',
      'pralaya',
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '10000',
      '-storepass',
      'pralayagrove2026',
      '-keypass',
      'pralayagrove2026',
      '-dname',
      'CN=Grove Games, O=Grove Games, L=Hyderabad, C=IN',
    ],
    { stdio: 'inherit' }
  );
}

// 5. Locate cached Gradle 8.11.1 binary & compile release APK
const userHome = process.env.USERPROFILE || process.env.HOME;
const distRoot = path.join(userHome, '.gradle', 'wrapper', 'dists');
let gradleBat = null;
for (const ver of ['gradle-8.11.1-bin', 'gradle-8.10.2-bin', 'gradle-8.14.3-all']) {
  const candidateBase = path.join(distRoot, ver);
  if (!fs.existsSync(candidateBase)) continue;
  const stack = [candidateBase];
  while (stack.length > 0) {
    const cur = stack.pop();
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.name === 'gradle.bat') {
        gradleBat = full;
        break;
      }
    }
    if (gradleBat) break;
  }
  if (gradleBat) break;
}

if (!gradleBat) {
  throw new Error('Could not find cached gradle.bat in ~/.gradle/wrapper/dists');
}

const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  ANDROID_HOME: process.env.ANDROID_HOME || path.join(userHome, 'AppData', 'Local', 'Android', 'Sdk'),
};

execFileSync(gradleBat, ['assembleRelease', '--no-daemon'], {
  cwd: path.join(root, 'android'),
  env,
  stdio: 'inherit',
  shell: true,
});

// 6. Copy signed APK cleanly to release/PRALAYA-v1.0.0.apk
fs.mkdirSync(releaseDir, { recursive: true });
const builtApk = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const destApk = path.join(releaseDir, 'PRALAYA-v1.0.0.apk');
fs.copyFileSync(builtApk, destApk);
console.log(`Built APK cleanly: ${destApk} (${(fs.statSync(destApk).size / (1024 * 1024)).toFixed(2)} MB)`);
