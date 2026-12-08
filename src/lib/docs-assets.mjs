// Serves the images next to the topics (valkey-doc/topics/*.png|jpg|jpeg|gif) at /topics/<file>,
// which build/init-topics.sh used to copy into content/topics/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { paths } from './paths.mjs';

const IMAGE = /\.(png|jpe?g|gif)$/i;
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' };
const images = () => (fs.existsSync(paths.topicsDir) ? fs.readdirSync(paths.topicsDir).filter((f) => IMAGE.test(f)) : []);

export function docsAssets() {
  return {
    name: 'valkey-docs-assets',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const m = /^\/topics\/([^/?#]+)/.exec(req.url ?? '');
          const file = m && decodeURIComponent(m[1]);
          if (file && IMAGE.test(file) && images().includes(file)) {
            res.setHeader('Content-Type', TYPES[file.split('.').pop().toLowerCase()]);
            fs.createReadStream(path.join(paths.topicsDir, file)).pipe(res);
          } else next();
        });
      },
      'astro:build:done': ({ dir }) => {
        const out = path.join(fileURLToPath(dir), 'topics');
        fs.mkdirSync(out, { recursive: true });
        for (const f of images()) fs.copyFileSync(path.join(paths.topicsDir, f), path.join(out, f));
      },
    },
  };
}
