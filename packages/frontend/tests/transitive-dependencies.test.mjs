import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const from = (parent, name) => createRequire(parent.resolve(name));

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'aiostreams-dependencies-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'src'));
  await writeFile(join(dir, 'src', 'index.ts'), '');
  await writeFile(join(dir, 'src', 'index.test.ts'), '');
  await writeFile(join(dir, 'src', 'README.md'), '');
  return dir;
}

test('ESLint loads a YAML configuration with nested rule options', async (t) => {
  const dir = await fixture(t);
  const path = join(dir, '.eslintrc.yml');
  await writeFile(
    path,
    'root: true\nenv:\n  node: true\nrules:\n  quotes: [error, single]\n'
  );

  const { Legacy } = require('@eslint/eslintrc');
  const array = new Legacy.ConfigArrayFactory().loadFile(path);
  assert.equal(array[0].root, true);
  assert.deepEqual(array[0].env, { node: true });
  assert.deepEqual(array[0].rules, { quotes: ['error', 'single'] });
});

test('Tailwind and its file watcher filter ordinary file names', async (t) => {
  const tailwind = from(require, 'tailwindcss');
  const chokidar = from(tailwind, 'chokidar');
  const micromatch = tailwind('micromatch');
  const anymatch = chokidar('anymatch');
  const readdirp = chokidar('readdirp');
  const names = ['index.ts', 'index.test.ts', 'README.md'];

  assert.deepEqual(micromatch(names, ['*.ts', '!*.test.ts']), ['index.ts']);
  const match = anymatch(['**/*.ts', '!**/*.test.ts']);
  assert.equal(match('src/index.ts'), true);
  assert.equal(match('src/index.test.ts'), false);
  assert.equal(match('src/README.md'), false);

  const dir = await fixture(t);
  const files = await readdirp.promise(dir, {
    fileFilter: ['*.ts', '!*.test.ts'],
  });
  assert.deepEqual(
    files.map((file) => file.path),
    [join('src', 'index.ts')]
  );
});

test('ESLint resolver selects source files and skips test files', async (t) => {
  const next = from(require, 'eslint-config-next');
  const resolver = from(next, 'eslint-import-resolver-typescript');
  const { globSync } = resolver('tinyglobby');
  const dir = await fixture(t);

  assert.deepEqual(
    globSync('src/**/*.ts', { cwd: dir, ignore: ['**/*.test.ts'] }),
    ['src/index.ts']
  );
});
