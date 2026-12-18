import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Finding {
  where: string;
  reason: string;
}

interface Term {
  text: string;
  line: number;
}

function git(repoDir: string, args: string[]): string {
  return execFileSync('git', args, { cwd: repoDir, encoding: 'utf8', maxBuffer: 1 << 29 });
}

export function loadTerms(termsPath: string): Term[] {
  if (!existsSync(termsPath)) throw new Error(`Missing ${termsPath}. Create it with one term per line.`);
  const terms = readFileSync(termsPath, 'utf8')
    .split('\n')
    .map((line, index) => ({ text: line.trim().toLowerCase(), line: index + 1 }))
    .filter((term) => term.text !== '');
  if (terms.length === 0) throw new Error(`${termsPath} has no terms.`);
  return terms;
}

const termsIn = (text: string, terms: Term[]): Term[] => {
  const lower = text.toLowerCase();
  return terms.filter((term) => lower.includes(term.text));
};

const hit = (where: string, term: Term): Finding => ({
  where,
  reason: `matches term on line ${term.line} of the terms file`,
});

function scanTrackedFiles(repoDir: string, terms: Term[]): Finding[] {
  const findings: Finding[] = [];
  for (const path of git(repoDir, ['ls-files', '-z']).split('\0').filter(Boolean)) {
    for (const term of termsIn(path, terms)) findings.push(hit(`path ${path}`, term));
    const file = join(repoDir, path);
    if (!existsSync(file)) continue;
    const bytes = readFileSync(file);
    if (bytes.includes(0)) continue;
    bytes
      .toString('utf8')
      .split('\n')
      .forEach((line, index) => {
        for (const term of termsIn(line, terms)) findings.push(hit(`${path}:${index + 1}`, term));
      });
  }
  return findings;
}

const isNoreplyEmail = (email: string): boolean =>
  email.endsWith('@users.noreply.github.com') || email === 'noreply@github.com';

function scanHistory(repoDir: string, terms: Term[]): Finding[] {
  if (git(repoDir, ['rev-list', '--all', '--count']).trim() === '0') return [];
  const findings: Finding[] = [];
  const fieldSeparator = '\u001f';
  const recordSeparator = '\u001e';
  const log = git(repoDir, [
    'log',
    '--all',
    `--format=%h${fieldSeparator}%an${fieldSeparator}%ae${fieldSeparator}%cn${fieldSeparator}%ce${fieldSeparator}%B${recordSeparator}`,
  ]);
  for (const record of log.split(recordSeparator).filter((entry) => entry.trim() !== '')) {
    const [hash, authorName, authorEmail, committerName, committerEmail, message] = record.trim().split(fieldSeparator);
    for (const email of [authorEmail, committerEmail]) {
      if (!isNoreplyEmail(email))
        findings.push({ where: `commit ${hash}`, reason: 'an author or committer email is not a noreply address' });
    }
    for (const term of termsIn([authorName, authorEmail, committerName, committerEmail, message].join('\n'), terms)) {
      findings.push(hit(`commit ${hash} header or message`, term));
    }
  }

  const seen = new Set<string>();
  let current = '';
  for (const line of git(repoDir, ['log', '--all', '-p', '--format=COMMIT %h']).split('\n')) {
    if (line.startsWith('COMMIT ')) current = line.slice('COMMIT '.length);
    else if (line.startsWith('+') && !line.startsWith('+++')) {
      for (const term of termsIn(line, terms)) {
        const key = `${current}:${term.line}`;
        if (seen.has(key)) continue;
        seen.add(key);
        findings.push(hit(`commit ${current} diff`, term));
      }
    }
  }
  return findings;
}

/** Findings name a place and a term-file line, never the term or the matched text. */
export function scrub(repoDir: string, termsPath = join(repoDir, '.scrub-terms')): Finding[] {
  const terms = loadTerms(termsPath);
  return [...scanTrackedFiles(repoDir, terms), ...scanHistory(repoDir, terms)];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const findings = scrub(process.cwd());
    for (const finding of findings) console.error(`${finding.where}: ${finding.reason}`);
    if (findings.length > 0) {
      console.error(`scrub: ${findings.length} finding(s)`);
      process.exit(1);
    }
    console.log('scrub: clean');
  } catch (error) {
    console.error(`scrub: ${(error as Error).message}`);
    process.exit(1);
  }
}
