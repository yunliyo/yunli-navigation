import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import subsetFont from 'subset-font';
import YAML from 'yaml';

const root = process.cwd();
const cacheDir = path.join(root, '.cache', 'fonts');
const fontOutDir = path.join(root, 'public', 'fonts');
const fontsStyleFile = path.join(root, 'src', 'styles', 'fonts.css');
const iconsStyleFile = path.join(root, 'src', 'styles', 'icons.css');

const scanDirs = ['src', 'data'];
const skipFiles = new Set([
  path.join(root, 'src', 'styles', 'fonts.css'),
  path.join(root, 'src', 'styles', 'icons.css'),
]);
const extensions = new Set(['.astro', '.ts', '.js', '.mjs', '.json', '.yaml', '.yml', '.md', '.css']);

const notoSources = [
  { part: 'latin', weight: 400, url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5.2.8/files/noto-sans-sc-latin-400-normal.woff2' },
  { part: 'latin', weight: 700, url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5.2.8/files/noto-sans-sc-latin-700-normal.woff2' },
  { part: 'cjk', weight: 400, url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5.2.8/files/noto-sans-sc-chinese-simplified-400-normal.woff2' },
  { part: 'cjk', weight: 700, url: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-sc@5.2.8/files/noto-sans-sc-chinese-simplified-700-normal.woff2' },
];

const faSources = {
  solid: { file: 'fa-solid-900.woff2', family: 'Font Awesome 6 Free', weight: 900, className: 'fa-solid' },
  regular: { file: 'fa-regular-400.woff2', family: 'Font Awesome 6 Free', weight: 400, className: 'fa-regular' },
  brands: { file: 'fa-brands-400.woff2', family: 'Font Awesome 6 Brands', weight: 400, className: 'fa-brands' },
};

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.astro', 'dist'].includes(entry.name)) continue;
      walk(full, files);
    } else if (extensions.has(path.extname(entry.name)) && !skipFiles.has(full)) {
      files.push(full);
    }
  }
  return files;
}

function sourceFiles() {
  return scanDirs.flatMap((dir) => walk(path.join(root, dir)));
}

function collectChars(files) {
  const chars = new Set();
  for (const file of files) {
    for (const ch of fs.readFileSync(file, 'utf8')) chars.add(ch);
  }
  for (const ch of ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~') chars.add(ch);
  for (const ch of '“”‘’—…·×©®™→↑↓←▲▶♫✓°') chars.add(ch);
  return chars;
}

const isCjk = (cp) =>
  (cp >= 0x3000 && cp <= 0x303f) ||
  (cp >= 0x3040 && cp <= 0x30ff) ||
  (cp >= 0x31f0 && cp <= 0x31ff) ||
  (cp >= 0x3400 && cp <= 0x4dbf) ||
  (cp >= 0x4e00 && cp <= 0x9fff) ||
  (cp >= 0xf900 && cp <= 0xfaff) ||
  (cp >= 0xfe30 && cp <= 0xfe4f) ||
  (cp >= 0xff00 && cp <= 0xffef);

function unicodeRanges(codepoints) {
  const cps = [...codepoints].sort((a, b) => a - b);
  const ranges = [];
  for (const cp of cps) {
    const last = ranges[ranges.length - 1];
    if (last && cp === last[1] + 1) last[1] = cp;
    else ranges.push([cp, cp]);
  }
  return ranges
    .map(([a, b]) =>
      a === b ? `U+${a.toString(16).toUpperCase()}` : `U+${a.toString(16).toUpperCase()}-${b.toString(16).toUpperCase()}`
    )
    .join(',');
}

async function download(url, dest) {
  if (fs.existsSync(dest)) return Buffer.from(fs.readFileSync(dest));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`下载字体失败 ${res.status}: ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return buf;
}

function loadIconMap() {
  const metaPath = path.join(root, 'node_modules', '@fortawesome', 'fontawesome-free', 'metadata', 'icons.yml');
  const icons = YAML.parse(fs.readFileSync(metaPath, 'utf8'));
  const map = new Map();
  const register = (token, styles, cp) => {
    const list = map.get(token) ?? [];
    for (const style of styles) list.push({ style, cp });
    map.set(token, list);
  };
  for (const [name, meta] of Object.entries(icons)) {
    const cp = parseInt(meta.unicode, 16);
    register(name, meta.styles, cp);
    const aliasNames = meta.aliases?.names;
    const aliases = Array.isArray(aliasNames) ? aliasNames : aliasNames ? Object.keys(aliasNames) : [];
    for (const alias of aliases) register(alias, meta.styles, cp);
  }
  return map;
}

const faPrefixSkip = new Set(['solid', 'regular', 'brands', 'light', 'thin', 'duotone', 'sharp', 'free', 'awesome']);

function collectIcons(files, iconMap) {
  const classRe = /fa-([a-z0-9]+(?:-[a-z0-9]+)*)/g;
  const fieldRe = /(?:^|[^\w-])(?:icon|brand)["']?\s*[:=]\s*["']?([a-z0-9]+(?:-[a-z0-9]+)*)["']?/gm;
  const used = new Map();

  const register = (name) => {
    const entry = iconMap.get(name);
    if (!entry) return;
    for (const { style, cp } of entry) {
      const set = used.get(style) ?? new Set();
      set.add(cp);
      used.set(style, set);
    }
  };

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const match of content.matchAll(classRe)) {
      if (!faPrefixSkip.has(match[1])) register(match[1]);
    }
    for (const match of content.matchAll(fieldRe)) register(match[1]);
  }
  return used;
}

async function buildNoto(files) {
  const chars = collectChars(files);
  const latinChars = [...chars].filter((c) => !isCjk(c.codePointAt(0))).join('');
  const cjkChars = [...chars].filter((c) => isCjk(c.codePointAt(0))).join('');
  const hash = crypto.createHash('sha1').update(`${latinChars}|${cjkChars}`).digest('hex');
  const hashFile = path.join(cacheDir, 'noto-charset.sha1');
  const targets = notoSources.map((s) => path.join(fontOutDir, `noto-sans-sc-${s.weight}-${s.part}.woff2`));
  const fresh = fs.existsSync(hashFile) && fs.readFileSync(hashFile, 'utf8').trim() === hash && targets.every((t) => fs.existsSync(t));

  if (!fresh) {
    for (const s of notoSources) {
      const srcPath = path.join(cacheDir, path.basename(s.url));
      const source = await download(s.url, srcPath);
      const text = s.part === 'latin' ? latinChars : cjkChars;
      const subset = await subsetFont(source, text, { targetFormat: 'woff2' });
      fs.writeFileSync(path.join(fontOutDir, `noto-sans-sc-${s.weight}-${s.part}.woff2`), subset);
      console.log(`[fonts] noto-sans-sc-${s.weight}-${s.part}.woff2 ${(subset.length / 1024).toFixed(1)} KB（源 ${(source.length / 1024).toFixed(1)} KB）`);
    }
    fs.writeFileSync(hashFile, hash);
  } else {
    console.log('[fonts] Noto Sans SC 字符集未变化，复用已有子集');
  }

  const latinRange = unicodeRanges([...latinChars].map((c) => c.codePointAt(0)));
  const cjkRange = unicodeRanges([...cjkChars].map((c) => c.codePointAt(0)));
  const rules = [400, 700]
    .map(
      (weight) => `@font-face {
  font-family: "Noto Sans SC";
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url("/fonts/noto-sans-sc-${weight}-latin.woff2") format("woff2");
  unicode-range: ${latinRange};
}

@font-face {
  font-family: "Noto Sans SC";
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url("/fonts/noto-sans-sc-${weight}-cjk.woff2") format("woff2");
  unicode-range: ${cjkRange};
}`
    )
    .join('\n\n');

  fs.writeFileSync(fontsStyleFile, `/* 由 scripts/subset-fonts.mjs 自动生成，请勿手动修改 */\n${rules}\n`);
  console.log(`[fonts] 生成 ${path.relative(root, fontsStyleFile)}（汉字 ${cjkChars.length} 个，拉丁字符 ${latinChars.length} 个）`);
}

async function buildFontAwesome(files) {
  const iconMap = loadIconMap();
  const used = collectIcons(files, iconMap);
  const faDir = path.join(root, 'node_modules', '@fortawesome', 'fontawesome-free', 'webfonts');

  const faceRules = [];
  const classRules = [
    '.fa-solid,.fa-regular,.fa-brands{display:inline-block;font-style:normal;font-variant:normal;line-height:1;text-rendering:auto;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}',
  ];

  for (const [style, cfg] of Object.entries(faSources)) {
    const cps = used.get(style);
    if (!cps || cps.length === 0) continue;
    const source = Buffer.from(fs.readFileSync(path.join(faDir, cfg.file)));
    const text = [...cps].map((cp) => String.fromCodePoint(cp)).join('');
    const subset = await subsetFont(source, text, { targetFormat: 'woff2' });
    const outName = `fa-${style}-subset.woff2`;
    fs.writeFileSync(path.join(fontOutDir, outName), subset);
    console.log(`[fonts] ${outName} ${(subset.length / 1024).toFixed(1)} KB（源 ${(source.length / 1024).toFixed(1)} KB，${cps.size} 个图标）`);

    faceRules.push(`@font-face {
  font-family: "${cfg.family}";
  font-style: normal;
  font-weight: ${cfg.weight};
  font-display: block;
  src: url("/fonts/${outName}") format("woff2");
  unicode-range: ${unicodeRanges(cps)};
}`);

    classRules.push(`.${cfg.className}{font-family:"${cfg.family}";font-weight:${cfg.weight}}`);

    for (const [token, entries] of iconMap) {
      const hit = entries.find((e) => e.style === style && cps.has(e.cp));
      if (!hit) continue;
      classRules.push(`.${cfg.className}.fa-${token}::before{content:"\\${hit.cp.toString(16)}"}`);
    }
  }

  fs.writeFileSync(
    iconsStyleFile,
    `/* 由 scripts/subset-fonts.mjs 自动生成，请勿手动修改 */\n${faceRules.join('\n\n')}\n\n${classRules.join('\n')}\n`
  );
  const total = Object.values(faSources)
    .map((c) => path.join(fontOutDir, `fa-${Object.keys(faSources).find((k) => faSources[k] === c)}-subset.woff2`))
    .filter((p) => fs.existsSync(p))
    .reduce((sum, p) => sum + fs.statSync(p).size, 0);
  console.log(`[fonts] 生成 ${path.relative(root, iconsStyleFile)}（FontAwesome 子集合计 ${(total / 1024).toFixed(1)} KB）`);
}

async function main() {
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.mkdirSync(fontOutDir, { recursive: true });
  fs.mkdirSync(path.dirname(fontsStyleFile), { recursive: true });

  const files = sourceFiles();
  await buildNoto(files);
  await buildFontAwesome(files);
}

main().catch((err) => {
  console.error('[fonts] 子集化失败：', err);
  process.exit(1);
});