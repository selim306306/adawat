#!/usr/bin/env node
/* يبني list.js من manifest.json — بيقيس حجم كل ملف من القرص ومدته لو صوت/فيديو.
   الاستخدام:  node build.mjs      (من جوه فولدر downloads)  */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(here, 'manifest.json'), 'utf8'));

const duration = (abs) => {
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', abs], { encoding: 'utf8' });
    const secs = Math.round(parseFloat(out.trim()));
    if (!Number.isFinite(secs)) return null;
    return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  } catch { return null; }
};

const files = [];
for (const item of manifest.files) {
  const abs = path.join(here, item.file);
  if (!fs.existsSync(abs)) { console.error('ناقص: ' + item.file); process.exitCode = 1; continue; }
  const st = fs.statSync(abs);
  files.push({
    title: item.title,
    file: item.file,
    saveAs: item.saveAs || path.basename(item.file),
    kind: item.kind || 'file',
    note: item.note || '',
    bytes: st.size,
    date: item.date || st.mtime.toISOString().slice(0, 10),
    duration: ['audio', 'video'].includes(item.kind) ? duration(abs) : null
  });
}

const totalBytes = files.reduce((n, f) => n + f.bytes, 0);
const out = `/* مولّد آليًا من manifest.json — متعدّلوش بإيدك. شغّل: node build.mjs */\nwindow.DL_FILES = ${JSON.stringify({ updated: manifest.updated, totalBytes, files }, null, 2)};\n`;
fs.writeFileSync(path.join(here, 'list.js'), out);
console.log(`${files.length} ملف — ${(totalBytes / 1048576).toFixed(2)} ميجا — اتكتب list.js`);
