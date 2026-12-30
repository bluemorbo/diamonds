import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

type FileSize = Readonly<{ path: string; bytes: number }>;

/** Only downloaded for a shared link or a phone's home screen, so players don't wait for them. */
const NOT_FOR_PLAYING: readonly string[] = ['share.jpg', 'apple-touch-icon.png'];

/** The illustrated cards, which phones never download. */
const isForLargeScreens = ({ path }: FileSize): boolean => /(jack|queen|king)-.*\.svg$/.test(path);

const formatLine = ({ path, bytes }: FileSize): string => `${(bytes / 1024).toFixed(2)} KB`.padStart(10) + `  ${path}`;

const files: readonly FileSize[] = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && !NOT_FOR_PLAYING.includes(entry.name))
  .map((entry) => join(entry.parentPath, entry.name))
  .map((path) => ({ path, bytes: gzipSync(readFileSync(path)).length }));

if (files.length === 0) {
  throw new Error('dist is empty: run "npm run build" first');
}

const totalOf = (path: string, group: readonly FileSize[]): FileSize => ({
  path,
  bytes: group.reduce((sum, { bytes }) => sum + bytes, 0),
});

const filesForEveryone = files.filter((file) => !isForLargeScreens(file));

const totals: readonly FileSize[] = [
  totalOf('total on phones (gzip)', filesForEveryone),
  totalOf('total on large screens (gzip), with the illustrated cards', files),
];

console.log([...filesForEveryone, ...totals].map((file) => formatLine(file)).join('\n'));
