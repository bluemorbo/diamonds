import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

type FileSize = Readonly<{ path: string; bytes: number }>;

const formatLine = ({ path, bytes }: FileSize): string => `${(bytes / 1024).toFixed(2)} KB`.padStart(10) + `  ${path}`;

const files: readonly FileSize[] = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .map((path) => ({ path, bytes: gzipSync(readFileSync(path)).length }));

if (files.length === 0) {
  throw new Error('dist is empty: run "npm run build" first');
}

const total: FileSize = {
  path: 'total (gzip)',
  bytes: files.reduce((sum, { bytes }) => sum + bytes, 0),
};

console.log([...files, total].map((file) => formatLine(file)).join('\n'));
