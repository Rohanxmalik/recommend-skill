# Claude Skill Recommender

A meta-skill for [Claude Code](https://claude.com/claude-code) that scans your entire skills directory and recommends the best-fitting skills for the task at hand — so you invoke the right skill *before* you start, not after.

Ships two parts:

| Part | What it is | Trigger |
|------|-----------|---------|
| `recommending-skills` skill | A ranking method Claude follows to match your task against every installed skill and return a ranked shortlist. | Manual — invoke by name or describe the need. |
| `suggest-skills` hook | A `UserPromptSubmit` hook that lexically pre-ranks skills on every prompt and injects the top matches as context. | Automatic — runs before each prompt. |

Use either or both. The skill does the smart ranking; the hook makes it automatic.

## Requirements

- Claude Code
- Node.js 18+ (for the scan script and hook)

## Install

### 1. The skill

Copy the skill into your user skills directory:

```bash
# macOS / Linux
cp -r skills/recommending-skills ~/.claude/skills/

# Windows (PowerShell)
Copy-Item -Recurse skills\recommending-skills $HOME\.claude\skills\
```

Invoke it any time with `/recommending-skills` or just ask: *"which skill fits this task?"*

### 2. The auto-suggest hook (optional)

Copy the scripts somewhere stable, e.g. `~/.claude/skill-recommender/`:

```bash
# macOS / Linux
mkdir -p ~/.claude/skill-recommender
cp hooks/suggest-skills.mjs scripts/scan-skills.mjs ~/.claude/skill-recommender/
```

Then register the hook in `~/.claude/settings.json`:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node ~/.claude/skill-recommender/suggest-skills.mjs"
          }
        ]
      }
    ]
  }
}
```

> **Windows note:** `~` may not expand in the hook command. Use a full path instead, e.g.
> `node C:\\Users\\<you>\\.claude\\skill-recommender\\suggest-skills.mjs`

Restart Claude Code (or start a new session) for the hook to load.

## How it works

1. **Inventory** — both scripts read every `SKILL.md` frontmatter (`name`, `description`) under `~/.claude/skills` and the project's `.claude/skills`. The skill prefers the skill list Claude already has in context and only falls back to the scan script.
2. **Score** — keyword/domain overlap between your task and each skill's `description` (descriptions say *when* a skill applies, which is exactly what we match on).
3. **Order** — process skills (brainstorming, debugging, TDD) lead; implementation/domain skills follow.
4. **Recommend** — a ranked shortlist (top 5) with a suggested invocation order.

## Tuning the hook

Edit constants at the top of `suggest-skills.mjs`:

- `MAX_SUGGESTIONS` — how many skills to surface (default 5).
- `MIN_SCORE` — minimum keyword hits before a skill shows (default 2; raise to reduce noise).

## Try the scanner directly

```bash
node scripts/scan-skills.mjs
```

Prints every installed skill as JSON — handy for debugging your inventory.

## License

MIT — see [LICENSE](LICENSE).
