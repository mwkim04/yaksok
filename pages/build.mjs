// 깃허브 페이지용 체험판 만들기: node pages/build.mjs <나올 폴더>   (npx로 esbuild를 받아 쓴다)
import { execFileSync } from 'node:child_process'; import { cpSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2]; if (!out) throw new Error('나올 폴더를 적어 주세요'); mkdirSync(out, { recursive: true });
cpSync(join(root, 'public'), out, { recursive: true }); cpSync(join(root, 'lib/places'), join(out, 'places'), { recursive: true }); writeFileSync(join(out, '.nojekyll'), '');
const shim = join(root, 'pages/node-shim.js');
const es = process.env.ESBUILD;   // 이미 받아 둔 esbuild가 있으면 그 경로
execFileSync(es || 'npx', [...(es ? [] : ['--yes', 'esbuild']), join(root, 'pages/local-api.js'), '--bundle', '--minify', '--format=iife', '--charset=utf8', ...['node:crypto', 'node:fs/promises', 'node:path'].map(m => '--alias:' + m + '=' + shim), '--outfile=' + join(out, 'local-api.js')], { stdio: 'inherit' });
const h = readFileSync(join(out, 'index.html'), 'utf8'), tag = '<script type="module" src="app.js">'; if (!h.includes(tag)) throw new Error('index.html이 바뀌었어요');
writeFileSync(join(out, 'index.html'), h.replace(tag, '<script src="local-api.js"></script>\n' + tag));
