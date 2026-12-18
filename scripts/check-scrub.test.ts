import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { scrub } from './check-scrub.ts';

const PLANTED = 'zzplanted';
const NOREPLY = 'someone@users.noreply.github.com';
const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function git(directory: string, ...args: string[]): void {
  execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd: directory });
}

function makeRepo(termsFile: string | null = `${PLANTED}\n`): string {
  const directory = mkdtempSync(join(tmpdir(), 'scrub-'));
  directories.push(directory);
  git(directory, 'init', '-q', '-b', 'main');
  if (termsFile !== null) writeFileSync(join(directory, '.scrub-terms'), termsFile);
  return directory;
}

function commit(directory: string, message: string, email = NOREPLY): void {
  git(directory, 'add', '-A', '--', ':!.scrub-terms');
  git(
    directory,
    '-c',
    'user.name=Someone',
    '-c',
    `user.email=${email}`,
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    message,
  );
}

test('a clean repository has no findings', () => {
  const directory = makeRepo();
  writeFileSync(join(directory, 'a.txt'), 'plain text\n');
  commit(directory, 'add a file');
  expect(scrub(directory)).toEqual([]);
});

test('a tracked file with a term is found by place, case-insensitively, without naming the term', () => {
  const directory = makeRepo();
  writeFileSync(join(directory, 'a.txt'), `one\ntwo ${PLANTED.toUpperCase()} two\n`);
  commit(directory, 'add a file');
  const findings = scrub(directory);
  expect(findings).toContainEqual({ where: 'a.txt:2', reason: 'matches term on line 1 of the terms file' });
  expect(JSON.stringify(findings).toLowerCase()).not.toContain(PLANTED);
});

test('a term in a file name is found', () => {
  const directory = makeRepo();
  writeFileSync(join(directory, `${PLANTED}.txt`), 'plain\n');
  commit(directory, 'add a file');
  expect(scrub(directory).map((finding) => finding.where)).toContain(`path ${PLANTED}.txt`);
});

test('a term in a commit message is found', () => {
  const directory = makeRepo();
  writeFileSync(join(directory, 'a.txt'), 'plain\n');
  commit(directory, `mention ${PLANTED}`);
  expect(scrub(directory).some((finding) => finding.where.endsWith('header or message'))).toBe(true);
});

test('a term that a later commit removed is still found in history', () => {
  const directory = makeRepo();
  writeFileSync(join(directory, 'a.txt'), `${PLANTED}\n`);
  commit(directory, 'add a file');
  writeFileSync(join(directory, 'a.txt'), 'clean\n');
  commit(directory, 'clean the file');
  const findings = scrub(directory);
  expect(findings.some((finding) => finding.where.endsWith('diff'))).toBe(true);
  expect(findings.some((finding) => finding.where === 'a.txt:1')).toBe(false);
});

test('an untracked file with a term is ignored', () => {
  const directory = makeRepo();
  writeFileSync(join(directory, 'a.txt'), 'plain\n');
  commit(directory, 'add a file');
  mkdirSync(join(directory, 'notes'));
  writeFileSync(join(directory, 'notes', 'local.txt'), `${PLANTED}\n`);
  expect(scrub(directory)).toEqual([]);
});

test('a commit with a personal email is found', () => {
  const directory = makeRepo();
  writeFileSync(join(directory, 'a.txt'), 'plain\n');
  commit(directory, 'add a file', 'someone@example.com');
  expect(scrub(directory).map((finding) => finding.reason)).toContain(
    'an author or committer email is not a noreply address',
  );
});

test('a missing or empty terms file fails instead of passing', () => {
  expect(() => scrub(makeRepo(null))).toThrow(/Missing/);
  expect(() => scrub(makeRepo('\n  \n'))).toThrow(/no terms/);
});
