import fs from 'node:fs';

export const APP_JS_FILES = [
  'js/edition.js', 'js/core.js',
  'js/library.js','js/transfer.js',
  'js/features.js','js/metadata.js',
  'js/insights.js',
  'js/studio.js',
  'js/stats.js',
  'js/settings.js',
  'js/quality.js',
  'js/bootstrap.js'
];

export function readAppSource(){
  return APP_JS_FILES.map((f)=>fs.readFileSync(f,'utf8')).join('\n');
}

export function readCss(){
  return fs.readFileSync('styles.css','utf8');
}
