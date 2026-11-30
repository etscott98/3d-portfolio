// Download Sketchfab models (glTF) into assets-src/ and record their credits.
//
//   node scripts/fetch-sketchfab.mjs <uid>:<name>[:env] ...
//
// Needs SKETCHFAB_TOKEN (read from the environment or .env.local).
// Sculptures go to assets-src/sculptures/raw/<name>/, environments (":env")
// to assets-src/environment/raw/<name>/. Credits (title, author, licence, URL)
// are merged into assets-src/credits.json for the site footer.
import { readFileSync, writeFileSync, mkdirSync, existsSync, createWriteStream } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import path from 'node:path';

function token() {
  if (process.env.SKETCHFAB_TOKEN) return process.env.SKETCHFAB_TOKEN;
  if (existsSync('.env.local')) {
    const m = readFileSync('.env.local', 'utf8').match(/^SKETCHFAB_TOKEN=(.+)$/m);
    if (m) return m[1].trim();
  }
  throw new Error('Set SKETCHFAB_TOKEN in .env.local');
}

const API = 'https://api.sketchfab.com/v3';
const auth = { Authorization: `Token ${token()}` };
const creditsPath = 'assets-src/credits.json';
const credits = existsSync(creditsPath) ? JSON.parse(readFileSync(creditsPath, 'utf8')) : {};

for (const arg of process.argv.slice(2)) {
  const [uid, name, kind] = arg.split(':');
  const dir = path.join(kind === 'env' ? 'assets-src/environment/raw' : 'assets-src/sculptures/raw', name);
  mkdirSync(dir, { recursive: true });

  const meta = await (await fetch(`${API}/models/${uid}`)).json();
  credits[name] = {
    title: meta.name,
    author: meta.user?.displayName || meta.user?.username,
    license: meta.license?.label,
    url: `https://sketchfab.com/3d-models/${uid}`,
  };

  const res = await fetch(`${API}/models/${uid}/download`, { headers: auth });
  if (!res.ok) {
    console.error(`${name}: download link failed (${res.status})`);
    continue;
  }
  const links = await res.json();
  const zip = path.join(dir, 'source.zip');
  const file = await fetch(links.gltf.url);
  await pipeline(Readable.fromWeb(file.body), createWriteStream(zip));
  execFileSync('unzip', ['-oq', zip, '-d', dir]);
  console.log(`${name}: ${(links.gltf.size / 1e6).toFixed(1)} MB, ${credits[name].license}, by ${credits[name].author}`);
}
writeFileSync(creditsPath, JSON.stringify(credits, null, 2));
