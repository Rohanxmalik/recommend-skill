#!/usr/bin/env node
// Scan installed Claude Code skills and print [{name, description, path}] as JSON.
// Sources: ~/.claude/skills (user) and ./.claude/skills (project). Cross-platform.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';

const roots = [
  join(homedir(), '.claude', 'skills'),
  join(process.cwd(), '.claude', 'skills'),
];

// Minimal YAML frontmatter parse — only the flat keys we need (name, description).
function parseFrontmatter(text) {
  const m = text.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    const val = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
    if (key) out[key] = val;
  }
  return out;
}

async function* walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return; // root may not exist — skip silently
  }
  for (const entry of entries) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.name === 'SKILL.md') yield p;
  }
}

const skills = [];
const seen = new Set();
for (const root of roots) {
  for await (const file of walk(root)) {
    try {
      const fm = parseFrontmatter(await readFile(file, 'utf8'));
      if (!fm.name && !fm.description) continue;
      const key = fm.name || file;
      if (seen.has(key)) continue;
      seen.add(key);
      skills.push({ name: fm.name || '', description: fm.description || '', path: file });
    } catch {
      // unreadable SKILL.md — skip
    }
  }
}

process.stdout.write(JSON.stringify(skills, null, 2) + '\n');
