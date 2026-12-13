/* Copies the web app from the repo root into www/, the folder Capacitor packs
   into the Android app. The root files stay the single source of truth, so an
   app fix is made in one place only. Run with: npm run web:copy */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'www');

const FILES = [
  'index.html',
  'styles.css',
  'redesign.css',
  'store.js',
  'app.js',
  'cloud-toast.js',
  'build-info.json',
  'react.production.min.js',
  'react-dom.production.min.js',
  'react-items.js',
  'react-invoices.js',
  'react-dashboard.js',
  'qrcode.min.js',
  'supabase.min.js',
  'jspdf.umd.min.js',
  'html2canvas.min.js',
  'manifest.json',
  'sw.js',
  'logo-icon-192.png',
  'logo-icon-512.png'
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const missing = [];
FILES.forEach(function (name) {
  const from = path.join(ROOT, name);
  if (!fs.existsSync(from)) { missing.push(name); return; }
  fs.copyFileSync(from, path.join(OUT, name));
});

if (missing.length) {
  console.error('Missing web files: ' + missing.join(', '));
  process.exit(1);
}

console.log('Copied ' + FILES.length + ' web files into www/');
