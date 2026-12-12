import { build } from 'esbuild';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

async function buildExtensionScripts() {
  await Promise.all([
    build({
      entryPoints: [resolve(root, 'src/background/index.ts')],
      bundle: true,
      format: 'esm',
      target: 'es2022',
      outfile: resolve(root, 'dist/background.js'),
      minify: true,
      sourcemap: false,
    }),
    build({
      entryPoints: [resolve(root, 'src/content/claimer.ts')],
      bundle: true,
      format: 'iife',
      target: 'es2022',
      outfile: resolve(root, 'dist/content/claimer.js'),
      minify: true,
      sourcemap: false,
    }),
  ]);

  console.log('✓ Built dist/background.js and dist/content/claimer.js');
}

buildExtensionScripts().catch((err) => {
  console.error(err);
  process.exit(1);
});
