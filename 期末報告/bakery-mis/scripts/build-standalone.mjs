import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');
const outerDir = path.resolve(rootDir, '..');

// 1. Find Vite-built CSS file in dist/assets
const cssFiles = fs.existsSync(assetsDir)
  ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.css'))
  : [];

if (cssFiles.length === 0) {
  throw new Error('找不到 Vite 編譯的 CSS 檔案，請先執行 vite build。');
}

const cssContent = cssFiles
  .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
  .join('\n');

// 2. Bundle src/main.tsx as classic IIFE (works directly via file:// without CORS/module errors)
const result = await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
  loader: {
    '.css': 'empty',
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

const jsContent = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// 3. Build standalone HTML
const standaloneHtml = `<!doctype html>
<html lang="zh-Hant-TW">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>麥香手作工坊｜線上預定與原物料管理資訊系統</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <style>${cssContent}</style>
  </head>
  <body class="antialiased">
    <div id="root"></div>
    <script>${jsContent}</script>
  </body>
</html>
`;

fs.writeFileSync(path.join(distDir, 'index.html'), standaloneHtml, 'utf8');
fs.writeFileSync(path.join(outerDir, 'index.html'), standaloneHtml, 'utf8');

console.log(`Standalone HTML generated:`);
console.log(`- ${path.join(distDir, 'index.html')}`);
console.log(`- ${path.join(outerDir, 'index.html')}`);
