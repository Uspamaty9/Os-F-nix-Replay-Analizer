import { createRequire } from "node:module"; const { build } = createRequire(import.meta.url)("esbuild");
const S = new URL('.', import.meta.url).pathname;
await build({ entryPoints: [S + 'sync-entry.js'], bundle: true, outfile: S + 'sync-out.js', loader: { '.js': 'jsx' }, logLevel: 'error', nodePaths: ['/opt/npm-tools/node_modules'], define: { 'process.env.NODE_ENV': '"development"' } });
