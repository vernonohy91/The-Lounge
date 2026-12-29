import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const versionCode = Number(process.env.ANDROID_VERSION_CODE);
const versionName = String(process.env.ANDROID_VERSION_NAME || '').trim();

if (!Number.isSafeInteger(versionCode) || versionCode < 1) {
  throw new Error('ANDROID_VERSION_CODE must be a positive integer.');
}
if (!versionName || versionName.length > 40) {
  throw new Error('ANDROID_VERSION_NAME must be a non-empty string of at most 40 characters.');
}

const candidates = ['android/app/build.gradle', 'android/app/build.gradle.kts'];
const gradlePath = candidates.find(existsSync);
if (!gradlePath) throw new Error('Could not find the generated Android app Gradle file.');

let source = readFileSync(gradlePath, 'utf8');
const codePattern = /(versionCode\s*=?\s*)\d+/;
const namePattern = /(versionName\s*=?\s*)["'][^"']*["']/;

if (!codePattern.test(source) || !namePattern.test(source)) {
  throw new Error(`Could not safely update versionCode/versionName in ${gradlePath}.`);
}

source = source.replace(codePattern, (_match, prefix) => `${prefix}${versionCode}`);
source = source.replace(namePattern, (_match, prefix) => `${prefix}"${versionName.replaceAll('"', '')}"`);
writeFileSync(gradlePath, source);
process.stdout.write(`Set Android versionCode=${versionCode}, versionName=${versionName}\n`);
