import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { field, landscape, portrait, icon } from './illustrations.js';

const root = new URL('../', import.meta.url);
const load = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const { zones } = await load('src/data/mapLayout.json');
const characters = await load('src/data/characters.json');

const STYLE_ANCHOR = 'Professor Layton game art style, European storybook illustration, hand-drawn sepia ink outlines, warm watercolor and gouache texture, cozy 19th-century steampunk village atmosphere, intricate architectural details, no text, no watermark';
const ORIGINAL = 'Create wholly original designs for an independent village, with no existing characters, locations, screen layouts, distinctive motifs or logos.';
const key = process.env.OPENAI_API_KEY;
const offline = process.argv.includes('--offline');
const model = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.6-sunburst';
const force = process.argv.includes('--force-png');

async function put(path, data) {
  const absolute = fileURLToPath(new URL('public/assets/' + path, root));
  await mkdir(dirname(absolute), { recursive: true });
  await writeFile(absolute, data);
}

async function existingPng(path) {
  try {
    const png = await readFile(new URL('public/assets/' + path, root));
    return png.length > 24 && png.readUInt32BE(0) === 0x89504e47 ? png : null;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

const jobs = [];
const manifest = { backgrounds: {}, npcs: {} };
for (const [id, zone] of Object.entries(zones)) {
  const stem = 'bg_' + zone.art;
  await put(stem + '.svg', landscape(zone, id));
  await put('maps/' + id + '.svg', field(zone, id));
  manifest.backgrounds[id] = stem + '.svg';
  jobs.push({ stem, set: manifest.backgrounds, key: id, prompt: zone.illustration + '. Wide eye-level establishing shot, soft late afternoon light, painterly atmospheric depth.' });
}

for (const [id, person] of Object.entries(characters)) {
  manifest.npcs[id] = {};
  for (const mood of ['neutral', 'nervous']) {
    const stem = 'npcs/' + id + '_' + mood;
    await put(stem + '.svg', portrait(person, id, mood));
    manifest.npcs[id][mood] = stem + '.svg';
    const expression = mood === 'neutral' ? 'relaxed neutral expression' : 'nervous raised inner eyebrows and tight mouth';
    jobs.push({ stem, set: manifest.npcs[id], key: mood, reference: mood === 'nervous' ? 'npcs/' + id + '_neutral.png' : null, transparent: true,
      prompt: 'A full body standing character whose role is a ' + person.prompt + ', ' + expression + '. Front three-quarter view, entire silhouette centered with margin. Use coat ' + person.coat + ', accent ' + person.accent + ', hair ' + person.hair + ', skin ' + person.skin + '. Isolated cutout with true transparent alpha, no white backdrop or ground.' });
  }
}
for (const kind of ['spark', 'board', 'gear', 'mail', 'crate', 'tea', 'lamp', 'cobble']) {
  await put('objects/' + kind + '.svg', icon(kind));
}

async function generate(job, reference) {
  const prompt = STYLE_ANCHOR + '. ' + ORIGINAL + ' ' + job.prompt;
  const params = { model, prompt, size: job.transparent ? '1024x1536' : '1536x864',
    background: job.transparent ? 'transparent' : 'opaque', quality: 'medium', output_format: 'png' };
  let body = JSON.stringify(params);
  const headers = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
  if (reference) {
    body = new FormData();
    for (const [name, value] of Object.entries(params)) body.set(name, value);
    body.set('prompt', prompt + ' Match the reference face, pose, framing, silhouette, hairstyle and clothes. Change only the expression.');
    body.set('image[]', new Blob([reference], { type: 'image/png' }), 'reference.png');
    delete headers['Content-Type'];
  }
  const result = await fetch('https://api.openai.com/v1/images/' + (reference ? 'edits' : 'generations'), {
    method: 'POST', headers, body, signal: AbortSignal.timeout(180_000),
  });
  if (!result.ok) throw new Error('OpenAI HTTP ' + result.status);
  const encoded = (await result.json()).data?.[0]?.b64_json;
  if (!encoded) throw new Error('OpenAI 응답에 이미지가 없습니다.');
  const png = Buffer.from(encoded, 'base64');
  if (png.length < 24 || png.readUInt32BE(0) !== 0x89504e47 ||
      (!job.transparent && png.readUInt32BE(16) * 9 !== png.readUInt32BE(20) * 16) ||
      (job.transparent && ![4, 6].includes(png[25]))) {
    throw new Error('PNG 크기 또는 투명 채널 형식이 올바르지 않습니다.');
  }
  return png;
}

// Publish an offline-ready manifest first, then select successful PNGs as they arrive.
for (const job of jobs) {
  if (!offline && await existingPng(job.stem + '.png')) job.set[job.key] = job.stem + '.png';
}
const saveManifest = () => put('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
await saveManifest();

if (key && !offline) {
  for (const job of jobs) {
    const path = job.stem + '.png';
    if (!force && job.set[job.key] === path) continue;
    try {
      const reference = job.reference ? await existingPng(job.reference) : null;
      const png = await generate(job, reference);
      await put(path, png);
      job.set[job.key] = path;
      await saveManifest();
      console.log('PNG ' + path);
    } catch (error) {
      console.warn(job.stem + ' · ' + (error.cause?.code || error.message) + ' · 기존 PNG 또는 SVG 사용');
      if (/HTTP (400|401|403|404|429)|fetch failed|timed out/.test(error.message)) break;
    }
  }
}
const selected = [...Object.values(manifest.backgrounds), ...Object.values(manifest.npcs).flatMap(Object.values)];
const pngCount = selected.filter((path) => path.endsWith('.png')).length;
console.log('배경 6장 · 초상화 16장 (PNG ' + pngCount + ', SVG ' + (22 - pngCount) + ') · 구역 지도 6장 · 지도 소품 8종');
