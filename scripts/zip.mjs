// Packages the built `dist/` folder into
// `release/copy-link-text-<version>.zip`, ready for Chrome Web Store upload.
// Uses the system `zip` binary (no extra deps).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(process.cwd());
const dist = resolve(root, 'dist');
const releaseDir = resolve(root, 'release');

if (!existsSync(dist)) {
  console.error('✗ dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const { name, version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const zipName = `${name}-${version}.zip`;
const zipPath = resolve(releaseDir, zipName);

mkdirSync(releaseDir, { recursive: true });
if (existsSync(zipPath)) rmSync(zipPath);

execFileSync('zip', ['-r', '-q', zipPath, '.', '-x', '.DS_Store', '-x', '*/.DS_Store'], {
  cwd: dist,
});
console.log(`✓ Packaged ${zipName} → release/${zipName}`);
