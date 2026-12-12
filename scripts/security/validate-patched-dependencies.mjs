import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const packagePath = resolve('package.json');
const lockPath = resolve('package-lock.json');
const packageJson = JSON.parse(readFileSync(packagePath, 'utf8'));
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));

const expectedDirect = {
  '@auth/prisma-adapter': '2.11.3',
  fflate: '0.8.3',
  'isomorphic-dompurify': '3.19.0',
  '@sentry/nextjs': '^11.27.0',
  'fast-xml-parser': '^5.12.1',
  next: '15.5.29',
  'next-auth': '5.0.0-beta.32',
  nodemailer: '^10.6.6',
  sharp: '0.35.6',
  undici: '^6.29.1',
  zod: '^4.6.7',
};
const expectedDev = {
  '@next/bundle-analyzer': '15.5.29',
  'eslint-config-next': '15.5.29',
  postcss: '8.5.26',
};
const expectedOverrides = {
  '@auth/core': '0.41.3',
  'baseline-browser-mapping': '2.11.21',
  'brace-expansion': '5.1.4',
  browserslist: '4.28.9',
  dompurify: '3.5.1',
  'fast-xml-parser': '^5.12.1',
  glob: '14.0.9',
  'js-yaml': '5.3.0',
  jsdom: '25.0.1',
  nanoid: '3.3.18',
  postcss: '8.5.26',
  'postcss-selector-parser': '6.1.5',
  'sharp': '0.35.6',
  'source-map-js': '1.3.0',
  ws: '8.23.2',
};

const failures = [];
for (const [name, version] of Object.entries(expectedDirect)) {
  if (packageJson.dependencies?.[name] !== version) {
    failures.push(`dependencies.${name}: esperado ${version}, encontrado ${packageJson.dependencies?.[name] ?? 'ausente'}`);
  }
}
for (const [name, version] of Object.entries(expectedDev)) {
  if (packageJson.devDependencies?.[name] !== version) {
    failures.push(`devDependencies.${name}: esperado ${version}, encontrado ${packageJson.devDependencies?.[name] ?? 'ausente'}`);
  }
}
for (const [name, version] of Object.entries(expectedOverrides)) {
  if (packageJson.overrides?.[name] !== version) {
    failures.push(`overrides.${name}: esperado ${version}, encontrado ${packageJson.overrides?.[name] ?? 'ausente'}`);
  }
}

const packageEntries = Object.entries(lock.packages || {});
function versionsFor(packageName) {
  const suffix = `/node_modules/${packageName}`;
  const windowsSuffix = `\\node_modules\\${packageName}`;
  return packageEntries
    .filter(([path]) => path === `node_modules/${packageName}` || path.endsWith(suffix) || path.endsWith(windowsSuffix))
    .map(([path, value]) => ({ path, version: value?.version }))
    .filter((item) => typeof item.version === 'string');
}

function requireExactInLock(packageName, expected) {
  const found = versionsFor(packageName);
  if (!found.length) {
    failures.push(`package-lock: ${packageName} não encontrado`);
    return;
  }
  for (const item of found) {
    if (item.version !== expected) {
      failures.push(`package-lock: ${packageName}@${item.version} em ${item.path}; esperado ${expected}`);
    }
  }
}

requireExactInLock('@sentry/nextjs', '11.27.0');
requireExactInLock('fast-xml-parser', '5.12.1');
requireExactInLock('next', '15.5.29');
requireExactInLock('next-auth', '5.0.0-beta.32');
requireExactInLock('@auth/core', '0.41.3');
requireExactInLock('@auth/prisma-adapter', '2.11.3');
requireExactInLock('sharp', '0.35.6');
requireExactInLock('fflate', '0.8.3');
requireExactInLock('nodemailer', '10.6.6');
requireExactInLock('zod', '4.6.7');
requireExactInLock('baseline-browser-mapping', '2.11.21');
requireExactInLock('browserslist', '4.28.9');
requireExactInLock('undici', '6.29.2');
requireExactInLock('brace-expansion', '5.1.4');
requireExactInLock('dompurify', '3.5.1');
requireExactInLock('glob', '14.0.9');
requireExactInLock('js-yaml', '5.3.0');
requireExactInLock('nanoid', '3.3.18');
requireExactInLock('postcss', '8.5.26');
requireExactInLock('postcss-selector-parser', '6.1.5');
requireExactInLock('source-map-js', '1.3.0');
requireExactInLock('ws', '8.23.2');
requireExactInLock('jsdom', '25.0.1');

if (failures.length) {
  console.error('VALIDAÇÃO DE DEPENDÊNCIAS CORRIGIDAS: REPROVADA');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('VALIDAÇÃO DE DEPENDÊNCIAS CORRIGIDAS: OK');
console.log(JSON.stringify({ expectedDirect, expectedDev, expectedOverrides }, null, 2));
