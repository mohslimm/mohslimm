import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const USERNAME = process.env.GITHUB_USERNAME || 'mohslimm';
const README_PATH = resolve(process.cwd(), 'README.md');
const START_MARKER = '<!-- STATS:START -->';
const END_MARKER = '<!-- STATS:END -->';

async function fetchGitHubProfile(username) {
  const headers = {
    'User-Agent': `${username}-profile-auto-sync`,
    Accept: 'application/vnd.github+json',
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(`https://api.github.com/users/${username}`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

function buildStatsBlock(profile, timestamp) {
  return [
    START_MARKER,
    '```',
    `Profile          :: @${profile.login}`,
    `Public Repos     :: ${profile.public_repos}`,
    `Followers        :: ${profile.followers}`,
    `Last Auto-Sync   :: ${timestamp}`,
    '```',
    END_MARKER,
  ].join('\n');
}

async function main() {
  const profile = await fetchGitHubProfile(USERNAME);
  const now = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const readme = await readFile(README_PATH, 'utf8');

  const startIdx = readme.indexOf(START_MARKER);
  const endIdx = readme.indexOf(END_MARKER);

  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Could not find ${START_MARKER} ... ${END_MARKER} markers in README.md`);
  }

  const updated =
    readme.slice(0, startIdx) +
    buildStatsBlock(profile, now) +
    readme.slice(endIdx + END_MARKER.length);

  if (updated !== readme) {
    await writeFile(README_PATH, updated, 'utf8');
    console.log(`Updated README.md stats for @${USERNAME} (${now})`);
  } else {
    console.log('README.md is already up to date.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
