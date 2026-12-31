// Builds dist/index.html, one self-contained page, from src/. No dependencies.
//
//   node tools/build.mjs           build once
//   node tools/build.mjs --check   fail if dist/index.html is out of date
//   node tools/build.mjs --serve   rebuild on every request, and print addresses a phone can open
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const out = join(root, 'dist', 'index.html');
const read = (path) => readFileSync(join(src, path), 'utf8');

/** Script parts share one scope and are joined in file-name order. */
const scripts = () =>
  readdirSync(join(src, 'js'))
    .filter((name) => name.endsWith('.js'))
    .sort()
    .map((name) => read(join('js', name)))
    .join('');

export function build() {
  return read('page.html').replace(/\/\* @include (\S+) \*\/\n/g, (_, path) =>
    path === 'js' ? scripts() : read(path),
  );
}

function serve(port = Number(process.env.PORT) || 8080) {
  createServer((request, response) => {
    if (new URL(request.url, 'http://x').pathname !== '/') return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(build());
  }).listen(port, () => {
    console.log(`This computer:  http://localhost:${port}/`);
    for (const list of Object.values(networkInterfaces()))
      for (const { family, internal, address } of list)
        if (family === 'IPv4' && !internal) console.log(`Same network:   http://${address}:${port}/`);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--serve')) serve();
  else if (process.argv.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(out, 'utf8');
    } catch {}
    if (current !== build()) {
      console.error('dist/index.html is out of date. Run: npm run build');
      process.exit(1);
    }
    console.log('dist/index.html is up to date');
  } else {
    mkdirSync(dirname(out), { recursive: true });
    const page = build();
    writeFileSync(out, page);
    console.log(`dist/index.html, ${(Buffer.byteLength(page) / 1024).toFixed(1)} KB`);
  }
}
