---
slug: '/ai-skills'
sidebar_position: 30
description: A free skill that teaches AI coding agents how to build queries, create selectors and mock query results in tests with SOQL Lib.
---

# AI Skills

Skills are short guides for AI coding agents, such as Claude Code, Cursor, Codex and GitHub Copilot. This skill tells your agent how to build queries, create selectors and mock query results in tests.

It is free and open source (MIT), like the library.

| Skill | What it helps with |
| --- | --- |
| `soql-lib` | Writing and reviewing queries, creating selector classes and mocking query results in unit tests |

[See the files on GitHub](https://github.com/beyond-the-cloud-dev/soql-lib/tree/main/skills/soql-lib)

## Install

Run this in the root folder of your Salesforce project. You need Node.js.

```bash
npx skills add beyond-the-cloud-dev/soql-lib
```

The installer asks which agent you use and copies the files to the right folder.

You can also copy the `skills/soql-lib` folder by hand: to `.claude/skills` for Claude Code, or to `.agents/skills` for Cursor, Codex and GitHub Copilot.

The skill does not install SOQL Lib itself. For that, see [Installation](/installation).

## Try it

Ask your agent for something like this:

> Add a selector for Opportunity with a filter for open deals, and a test that mocks it.

The agent loads the skill on its own. You don't need to name it.

## Update

```bash
npx skills update
```

## Rules (optional)

A skill is loaded when the agent needs it. A rule is short and applies to every Apex file. If your agent forgets about SOQL Lib, copy the rule as well:

- Claude Code: [`.claude/rules/soql-lib.md`](https://github.com/beyond-the-cloud-dev/soql-lib/blob/main/.claude/rules/soql-lib.md)
- Cursor: [`.cursor/rules/soql-lib.mdc`](https://github.com/beyond-the-cloud-dev/soql-lib/blob/main/.cursor/rules/soql-lib.mdc)

## Something wrong or missing?

Open an [issue](https://github.com/beyond-the-cloud-dev/soql-lib/issues) or a pull request.

Need help with your project? [Talk to us](https://beyondthecloud.dev/contact?utm_source=soql-lib&utm_medium=docs&utm_campaign=ai-skills).
