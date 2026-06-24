---
name: recommending-skills
description: Use when starting a task and unsure which installed skill to use, when there are too many skills to scan, or before sending a prompt to find the best-matching skills for the work at hand.
---

# Recommending Skills

## Overview

Match the user's task intent against every installed skill's description, then return a short ranked list of the best fits. Core principle: **the right skill, invoked first, changes how the whole task is done — so pick it before acting, not after.**

This skill is a ranking method. It does not do the task; it tells you (and the user) which skills to invoke for the task.

## When to Use

- User asks "which skill should I use for X?"
- A task is starting and many skills exist — too many to eyeball.
- Before responding to a fresh request, to surface non-obvious matches.
- The user invokes this skill by name or via the optional auto-suggest hook.

**Do NOT use** when the task already names a skill explicitly, or when no skills are installed.

## Method

1. **Extract intent.** Restate the task in one line. Pull keywords: domain (web, db, video, git…), action (create, debug, review, deploy…), artifacts (component, PR, migration, API…).

2. **Get the inventory.** Prefer the skill list already injected into context this session. If absent or stale, run the scan script:
   ```bash
   node scripts/scan-skills.mjs
   ```
   It emits `[{name, description, path}]` from every `SKILL.md` under `~/.claude/skills` and the project's `.claude/skills`.

3. **Score each skill** against the intent keywords by description match. Higher = more keyword + domain overlap.

4. **Order by category, not raw score.** Process skills run FIRST (they decide HOW): brainstorming, systematic-debugging, test-driven-development, writing-plans. Then implementation/domain skills. (See `using-superpowers` priority rule.)

5. **Output the ranked table** — top 3–5 only:

   | Rank | Skill | Why it fits | Invoke | Confidence |
   |------|-------|-------------|--------|-----------|

   End with a one-line **suggested order** (e.g. "brainstorming → frontend-patterns").

## Quick Reference

| Situation | Lead with |
|-----------|-----------|
| Building something new | a process skill (brainstorming) first |
| Fixing a bug | systematic-debugging first |
| Many close matches | show top 5, mark confidence |
| Zero matches | say so — don't invent a skill name |

## Common Mistakes

- **Recommending what a skill DOES instead of WHEN it fits** — rank on triggering conditions.
- **Skipping process skills** — a domain skill without brainstorming/debugging first often solves the wrong thing.
- **Inventing skill names** — only recommend skills that actually exist in the inventory.
- **Returning 15 skills** — cap at 5; noise kills usefulness.
- **Ranking on the skill name alone** — read the description; names mislead.
