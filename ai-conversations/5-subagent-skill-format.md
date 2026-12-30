# Sub-agent: Agent Skills format

Started by the development conversation to read the specification of the Agent Skills format. Its "user" is the development session.

---

## Request from the development session · 11:28

> Fetch https://agentskills.io/specification (and https://agentskills.io/home if useful, and https://code.claude.com/docs/en/skills). Tell me concisely, as of the page's current text: (1) the required and optional frontmatter fields of SKILL.md with their exact constraints (lengths, allowed characters, must name match the folder), (2) the recommended folder layout and how scripts should be referenced (relative paths, base directory), (3) recommended SKILL.md size, (4) any official validator command, (5) which agents are listed as supporting the standard, and the folder each one reads project skills from if stated (e.g. .claude/skills, .agents/skills), (6) in Claude Code, how to refer to the skill's own folder in commands (e.g. ${CLAUDE_SKILL_DIR}). Quote field constraints precisely but keep quotes short.

<details><summary><b>Action</b> · 11:28 · WebFetch</summary>

```
{
 "url": "https://agentskills.io/specification",
 "prompt": "Extract exactly: (1) required and optional SKILL.md frontmatter fields with exact constraints (name: length, allowed characters, must match folder name; description: length; license, compatibility, metadata, allowed-tools), (2) recommended folder layout and how scripts/references/assets are referenced (relative paths, base directory), (3) recommended SKILL.md size / line or token limits, (4) any official validator command (e.g. skills-ref), (5) any list of agents/tools that support the standard and their project skill directories (e.g. .claude/skills, .agents/skills). Keep quotes short."
}
```

Result:

````
Fetched https://agentskills.io/specification (HTTP 200 OK, text/markdown, 8029 characters).
<fetched-web-content>
---
agent:
  instructions: Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.
  endpoint: https://agentskills.io/.well-known/search?q={query}
  method: GET
  documentation: https://developers.cloudflare.com/ai-search/how-to/search-for-agents/
---

> ## Documentation Index
> Fetch the complete documentation index at: https://agentskills.io/llms.txt
> Use this file to discover all available pages before exploring further.

# Specification

> The complete format specification for Agent Skills.

## Directory structure

A skill is a directory containing, at minimum, a `SKILL.md` file:

```
skill-name/
├── SKILL.md          # Required: metadata + instructions
├── scripts/          # Optional: executable code
├── references/       # Optional: documentation
├── assets/           # Optional: templates, resources
└── ...               # Any additional files or directories
```

## `SKILL.md` format

The `SKILL.md` file must contain YAML frontmatter followed by Markdown content.

### Frontmatter

| Field | Required | Constraints |
| - | - | - |
| `name` | 

[… 6466 characters left out …]

le references one level deep from `SKILL.md`. Avoid deeply nested reference chains.

## Validation

Use the [skills-ref](https://github.com/agentskills/agentskills/tree/main/skills-ref) reference library to validate your skills:

```bash theme={null}
skills-ref validate ./my-skill
```

This checks that your `SKILL.md` frontmatter is valid and follows all naming conventions.

</fetched-web-content>
````

</details>

<details><summary><b>Action</b> · 11:28 · WebFetch</summary>

```
{
 "url": "https://agentskills.io/home",
 "prompt": "List any agents/tools listed as supporting the Agent Skills standard, and any stated project skill folders (e.g. .claude/skills, .agents/skills). Also any validator command mentioned."
}
```

Result:

````
Fetched https://agentskills.io/home (HTTP 200 OK, text/markdown, 3569 characters).
<fetched-web-content>
---
agent:
  instructions: Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.
  endpoint: https://agentskills.io/.well-known/search?q={query}
  method: GET
  documentation: https://developers.cloudflare.com/ai-search/how-to/search-for-agents/
---

> ## Documentation Index
> Fetch the complete documentation index at: https://agentskills.io/llms.txt
> Use this file to discover all available pages before exploring further.

# Agent Skills Overview

> A standardized way to give AI agents new capabilities and expertise.

## What are Agent Skills?

Agent Skills are a lightweight, open format for extending AI agent capabilities with specialized knowledge and workflows.

At its core, a skill is a folder containing a `SKILL.md` file. This file includes metadata (`name` and `description`, at minimum) and instructions that tell an agent how to perform a specific task. Skills can also bundle scripts, reference materials, templates, and other resources.

```
my-skill/
├── SKILL.md          # Required: metadata + instructions
├── scripts/          # Optional: executa

[… 1997 characters left out …]

ttps://github.com/agentskills/agentskills) or [Discord](https://discord.gg/MKPE9g8aUy)!

## Get started with Agent Skills

> [card] [Quickstart](https://agentskills.io/skill-creation/quickstart.md)
>
> Create your first Agent Skill and see it in action.

> [card] [Specification](https://agentskills.io/specification.md)
>
> The complete format specification for Agent Skills.

</fetched-web-content>
````

</details>

<details><summary><b>Action</b> · 11:28 · WebFetch</summary>

```
{
 "url": "https://code.claude.com/docs/en/skills",
 "prompt": "Explain how to refer to the skill's own folder in commands and content, e.g. ${CLAUDE_SKILL_DIR}; list all string substitution variables available in SKILL.md; state where project skills live (.claude/skills) and any frontmatter fields specific to Claude Code. Keep quotes short."
}
```

Result:

```
Fetched https://code.claude.com/docs/en/skills (HTTP 200 OK, text/markdown, 109715 characters, truncated to the first 39949, then a model-extracted summary of the rest).
<fetched-web-content>
---
agent:
  instructions: Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.
  endpoint: https://code.claude.com/docs/.well-known/search?q={query}
  method: GET
  documentation: https://developers.cloudflare.com/ai-search/how-to/search-for-agents/
---

> ## Documentation Index
> Fetch the complete documentation index at: https://code.claude.com/docs/llms.txt
> Use this file to discover all available pages before exploring further.

# Extend Claude with skills

> Create, manage, and share skills to extend Claude's capabilities in Claude Code. Includes custom commands and bundled skills.

Skills extend what Claude can do. Create a `SKILL.md` file with instructions, and Claude adds it to its toolkit. Claude uses skills when relevant, or you can invoke one directly with `/skill-name`.

Create a skill when you keep pasting the same instructions, checklist, or multi-step procedure into chat, or when a section of CLAUDE.md has grown into a procedure rather than a fact. Unli

[… 41754 characters left out …]

ork`
- `background`: set `false` to wait for a forked skill's result
- `hooks`: hook definitions scoped to the skill
- `paths`: glob patterns that activate the skill
- `shell`: `bash` or `powershell` for injected commands

Frontmatter fields outside the spec cause a hard error when you upload a skill to claude.ai or the Skills API, so keep those paths to the six spec fields.
</fetched-web-content>
```

</details>

<details><summary><b>Action</b> · 11:28 · SubagentHandback</summary>

```
Sources read: https://agentskills.io/specification (HTTP 200), https://agentskills.io/home (HTTP 200), https://code.claude.com/docs/en/skills (HTTP 200; the page was truncated at about 40k of 110k characters, and the rest came as a model-extracted summary, so the Claude Code points below rest partly on that summary).

(1) Frontmatter (spec table)
- name, required. "Max 64 characters" in the table; body says "Must be 1-64 characters". Only lowercase letters, numbers and hyphens ("a-z", "0-9", "-"). Must not start or end with a hyphen, must not contain "--", and "Must match the parent directory name".
- description, required. "Must be 1-1024 characters". Non-empty. Should say what the skill does and when to use it.
- license, optional. Short license name or bundled license file reference.
- compatibility, optional. "Must be 1-500 characters if provided". Only for environment requirements.
- metadata, optional. Map from string keys to string values.
- allowed-tools, optional. Space-separated string, marked "(Experimental)". Example: "Bash(git:*) Bash(jq:*) Read".
- Claude Code's page says the spec allows only these six fields, and lists Claude Code-only fields: when_to_use, argument-hint, arguments, disable-model-invocation, user-invocable, disallowed-tools, model, effort, context, agent, background, hooks, paths, shell. It warns that fields outside the spec cause a hard error when uploading to claude.ai or the Skills API.

(2) Layout and script references
- Layout: "skill-name/" containing SKILL.md (required), plus optional scripts/, references/, assets/, and "any additional files or directories".
- Spec: "use relative paths from the skill root", e.g. references/REFERENCE.md. Keep references one level deep from SKILL.md. The spec does not name a "base directory" concept.
- Claude Code: ${CLAUDE_SKILL_DIR} "expands to the directory containing the skill's SKILL.md". It works in the body and in allowed-tools Bash rules, e.g. Bash("${CLAUDE_SKILL_DIR}/scripts/render.sh" *). For a project-level path use ${CLAUDE_PROJECT_DIR}.

(3) Size
- Spec: "Keep your main SKILL.md under 500 lines." Instructions "< 5000 tokens recommended". Metadata is about 100 tokens. Move detailed material to reference files.

(4) Validator
- "skills-ref validate ./my-skill" (reference library at github.com/agentskills/agentskills, skills-ref directory). It checks frontmatter validity and naming conventions.

(5) Supporting agents and folders
- Not stated on the pages read. The home page says to see the Client Showcase at https://agentskills.io/clients.md, which I did not fetch. The Claude Code page says its project location is .claude/skills/<skill-name>/SKILL.md, and it says Claude Code "follows the Agent Skills open standard". The "Using skill frontmatter outside Claude Code" section was not read. No .agents/skills path appears in the pages read.

(6) Claude Code own-folder reference
- ${CLAUDE_SKILL_DIR}, as in (2). Other substitutions: $ARGUMENTS, $ARGUMENTS[N], $N, $name, ${CLAUDE_SESSION_ID}, ${CLAUDE_EFFORT}, ${CLAUDE_PROJECT_DIR}, and plugin-only ${CLAUDE_PLUGIN_ROOT} and ${CLAUDE_PLUGIN_DATA}.
- Project skills: .claude/skills/<skill-name>/SKILL.md at the project root. Personal: ~/.claude/skills/. Claude Code also loads from parent directories up to the repo root, and nested .claude/skills dirs load on demand.
- Claude Code notes that a folder name matching "name" is the command name, and that a skill folder cannot be named "synced" or "anthropic-skills".

URLs read: https://agentskills.io/specification, https://agentskills.io/home, https://code.claude.com/docs/en/skills (partial, plus summary).
```

Result:

```
{"success":true,"message":"Report delivered to your caller."}
```

</details>
