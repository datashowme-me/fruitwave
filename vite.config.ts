import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';

const EXTENSION_ZIP_NAME = 'fruitwave-chrome-extension-v3.0.0.zip';
const MIN_ZIP_BYTES = 5 * 1024 * 1024;

function ensureExtensionZipPlugin(): Plugin {
  let inflightBuild: Promise<void> | null = null;

  const ensureZipExists = (rootDir: string): Promise<string> => {
    const zipPath = path.join(rootDir, 'public', EXTENSION_ZIP_NAME);
    if (fs.existsSync(zipPath) && fs.statSync(zipPath).size >= MIN_ZIP_BYTES) {
      return Promise.resolve(zipPath);
    }
    if (!inflightBuild) {
      inflightBuild = new Promise<void>((resolve, reject) => {
        execFile('npm', ['run', 'build'], { cwd: rootDir, maxBuffer: 20 * 1024 * 1024 }, (err) => {
          inflightBuild = null;
          if (err) reject(err);
          else resolve();
        });
      });
    }
    return inflightBuild.then(() => zipPath);
  };

  return {
    name: 'ensure-extension-zip',
    configureServer(server) {
      const rootDir = path.resolve(import.meta.dirname, '.');
      server.middlewares.use(async (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (cleanUrl !== `/${EXTENSION_ZIP_NAME}`) {
          return next();
        }
        try {
          const zipPath = await ensureZipExists(rootDir);
          if (!fs.existsSync(zipPath)) {
            res.statusCode = 500;
            res.end('Extension ZIP generation failed');
            return;
          }
          const stat = fs.statSync(zipPath);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/zip');
          res.setHeader('Content-Length', String(stat.size));
          res.setHeader('Content-Disposition', `attachment; filename="${EXTENSION_ZIP_NAME}"`);
          res.setHeader('Cache-Control', 'no-store');
          if (req.method === 'HEAD') {
            res.end();
            return;
          }
          const stream = fs.createReadStream(zipPath);
          stream.on('error', () => {
            if (!res.headersSent) res.statusCode = 500;
            res.end();
          });
          stream.pipe(res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(`Failed to pack extension ZIP: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss(), ensureExtensionZipPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    optimizeDeps: {
      entries: ['index.html'],
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

