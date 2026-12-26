import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const project = process.cwd();
const inventory = JSON.parse(fs.readFileSync(path.join(project, 'docs/audit-mindik-tag-inventory.json'), 'utf8'));
const source = 'D:\\Format tamplate mindik input website';
export default defineConfig({
  root: path.join(project, 'scripts/spdp-harness'),
  plugins: [react(), {
    name: 'isolated-supabase-and-docx', enforce: 'pre',
    resolveId(id) { if (/^(?:\.\.\/)+supabaseClient(?:\.js)?$/.test(id)) return path.join(project, 'scripts/spdp-harness/supabase-mock.js'); },
    configureServer(server) {
      server.middlewares.use('/local-docx/', (req, res) => {
        const rawCode = decodeURIComponent((req.url || '').split('?')[0].replace(/^\//, ''));
        const cleanCode = rawCode.replace(/\.docx$/i, '').trim();
        const strippedPrefix = cleanCode.replace(/^\d+_/, '');
        const record =
          inventory.find((r) => r.kode === cleanCode) ||
          inventory.find((r) => r.kode === strippedPrefix);
        if (!record) { res.statusCode = 404; res.end(); return; }
        const target = path.resolve(source, record.file_relatif);
        if (!target.toLowerCase().startsWith(source.toLowerCase() + path.sep)) { res.statusCode = 403; res.end(); return; }
        if (!fs.existsSync(target)) { res.statusCode = 404; res.end('Master file not found locally'); return; }
        const stat = fs.statSync(target);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Length', String(stat.size));
        fs.createReadStream(target).pipe(res);
      });
    }
  }],
  server: { host: '127.0.0.1', port: 5187, strictPort: true, fs: { allow: [project] } }
});
