import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(path.join(root, 'src/style.css'), 'utf8');
const js = readFileSync(path.join(root, 'src/main.js'), 'utf8')
  .replace(/^import\s+["']\.\/style\.css["'];?\s*/m, '')
  .replace(/<\/script/gi, '<\\/script');
const html = [
  '<!doctype html>',
  '<html lang="en"><head><meta charset="UTF-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
  '<meta name="theme-color" content="#f6f1e7">',
  '<meta name="description" content="A quiet, private place for your little circle.">',
  '<title>The Lounge · 小圈子 — Standalone Preview</title>',
  `<style>\n${css}\n</style></head><body><div id="app"></div>`,
  `<script>\n${js}\n</script>`,
  '</body></html>'
].join('\n');
writeFileSync(path.join(root, 'prototype-preview.html'), html);
process.stdout.write('Updated prototype-preview.html\n');
