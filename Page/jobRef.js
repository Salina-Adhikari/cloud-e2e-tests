// Passes the freshly-created job title from the employer spec to the seeker spec
// (they run as separate Playwright projects/processes). Enables a unique,
// not-yet-applied job per run so the apply test is re-runnable.
import fs from 'fs';
import path from 'path';

const FILE = path.resolve(process.cwd(), '.last-job-title');

export function makeJobTitle(prefix = 'ty') {
  return `${prefix}-${Date.now()}`;
}

export function saveJobTitle(title) {
  fs.writeFileSync(FILE, title, 'utf8');
}

export function loadJobTitle() {
  return fs.readFileSync(FILE, 'utf8').trim();
}
