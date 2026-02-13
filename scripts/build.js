const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const isDev = args.includes('--dev');
const isWatch = args.includes('--watch');

const distDir = path.resolve(__dirname, '..', 'dist');

function copyFileSync(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function cleanDist() {
  if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true });
  }
  fs.mkdirSync(distDir, { recursive: true });
}

function copyStaticFiles() {
  const root = path.resolve(__dirname, '..');

  // manifest.json
  copyFileSync(
    path.join(root, 'public', 'manifest.json'),
    path.join(distDir, 'manifest.json')
  );

  // icons
  const iconsDir = path.join(root, 'public', 'icons');
  if (fs.existsSync(iconsDir)) {
    copyDirSync(iconsDir, path.join(distDir, 'icons'));
  }

  // content styles
  const contentStyles = path.join(root, 'src', 'content', 'styles.css');
  if (fs.existsSync(contentStyles)) {
    copyFileSync(contentStyles, path.join(distDir, 'content', 'styles.css'));
  }

  // popup HTML and CSS
  const popupHtml = path.join(root, 'src', 'popup', 'popup.html');
  if (fs.existsSync(popupHtml)) {
    copyFileSync(popupHtml, path.join(distDir, 'popup', 'popup.html'));
  }
  const popupCss = path.join(root, 'src', 'popup', 'popup.css');
  if (fs.existsSync(popupCss)) {
    copyFileSync(popupCss, path.join(distDir, 'popup', 'popup.css'));
  }

  // network interceptor (MAIN world script — separate entry)
  const interceptor = path.join(root, 'src', 'content', 'network-interceptor.ts');
  if (fs.existsSync(interceptor)) {
    // Built separately below as its own entry point
  }
}

async function build() {
  cleanDist();

  const entryPoints = ['src/content/index.ts', 'src/popup/popup.ts'];

  // Add network interceptor if it exists
  const interceptorPath = path.resolve(__dirname, '..', 'src', 'content', 'network-interceptor.ts');
  if (fs.existsSync(interceptorPath)) {
    entryPoints.push('src/content/network-interceptor.ts');
  }

  // Content scripts use IIFE for reliable injection without "type: module"
  const contentEntries = entryPoints.filter(e => e.includes('content/'));
  const popupEntries = entryPoints.filter(e => !e.includes('content/'));

  const contentBuildOptions = {
    entryPoints: contentEntries,
    bundle: true,
    outdir: distDir,
    outbase: 'src',
    format: 'iife',
    target: 'chrome120',
    minify: !isDev,
    sourcemap: isDev,
    logLevel: 'info',
  };

  // Popup uses ESM (loaded with type="module")
  const popupBuildOptions = {
    entryPoints: popupEntries,
    bundle: true,
    outdir: distDir,
    outbase: 'src',
    format: 'esm',
    target: 'chrome120',
    minify: !isDev,
    sourcemap: isDev,
    logLevel: 'info',
  };


  if (isWatch) {
    const ctx = await esbuild.context(contentBuildOptions);
    const ctx2 = await esbuild.context(popupBuildOptions);
    copyStaticFiles();
    console.log('Watching for changes...');
    await Promise.all([ctx.watch(), ctx2.watch()]);
  } else {
    await Promise.all([
      esbuild.build(contentBuildOptions),
      esbuild.build(popupBuildOptions),
    ]);
    copyStaticFiles();
    console.log(`Build complete (${isDev ? 'dev' : 'prod'})`);
  }
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
