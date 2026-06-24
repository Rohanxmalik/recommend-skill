#!/usr/bin/env node
// UserPromptSubmit hook: lexically rank installed skills against the user's prompt
// and inject the top matches as context. Lightweight pre-filter — Claude does the
// real selection via the `recommending-skills` skill.
//
// Wire up in settings.json (see README). Exits silently (code 0) on any problem so
// it can never block a prompt.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';

const MAX_SUGGESTIONS = 5;
const MIN_SCORE = 2; // require at least N keyword hits to surface a skill (reduces noise)

const STOP = new Set(
  ('the a an to of and or in on for with use using when before after my our your this that ' +
   'i you it is are be can could would should how do does make help me please need want get ' +
   'add fix new from into out over about').split(' ')
);

async function readPrompt() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  try {
    return (JSON.parse(input).prompt || '').toString();
  } catch {
    return input; // fall back to raw stdin
  }
}

function parseFrontmatter(text) {
  const m = text.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    out[key] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

async function* walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.name === 'SKILL.md') yield p;
  }
}

try {
  const promptRaw = await readPrompt();
  if (!promptRaw.trim()) process.exit(0);

  const terms = [...new Set(
    promptRaw.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w))
  )];
  if (!terms.length) process.exit(0);

  const roots = [
    join(homedir(), '.claude', 'skills'),
    join(process.cwd(), '.claude', 'skills'),
  ];
  const skills = [];
  const seen = new Set();
  for (const root of roots) {
    for await (const file of walk(root)) {
      try {
        const fm = parseFrontmatter(await readFile(file, 'utf8'));
        if (!fm.name || !fm.description) continue;
        if (seen.has(fm.name)) continue;
        seen.add(fm.name);
        skills.push(fm);
      } catch {}
    }
  }

  const scored = skills
    .map((s) => {
      const hay = `${s.name} ${s.description}`.toLowerCase();
      let score = 0;
      for (const t of terms) if (hay.includes(t)) score++;
      return { name: s.name, description: s.description, score };
    })
    .filter((s) => s.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_SUGGESTIONS);

  if (!scored.length) process.exit(0);

  const lines = scored.map((s) => `- ${s.name}: ${s.description}`);
  process.stdout.write(
    'Possibly relevant skills for this task (invoke via the Skill tool if they apply; ' +
    'use `recommending-skills` to rank properly):\n' + lines.join('\n') + '\n'
  );
} catch {
  // never block a prompt
}
process.exit(0);
