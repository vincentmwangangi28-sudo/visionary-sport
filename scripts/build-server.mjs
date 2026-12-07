import * as esbuild from 'esbuild';
import path from 'path';
import fs from 'fs';

const outDir = path.resolve(process.cwd(), 'dist-server');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

await esbuild.build({
  entryPoints: [path.resolve(process.cwd(), 'server.ts')],
  outfile: path.resolve(outDir, 'server.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  sourcemap: false,
  logLevel: 'info',
});
