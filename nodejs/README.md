# Node.js and TypeScript

Mixin kit that installs Node.js, npm, TypeScript and the TypeScript Language Server, then enables the TypeScript LSP plugin for Claude Code.

## What it installs

- `nodejs-<version>` from Docker Hardened Images (only if `node` isn't already present)
- `npm` (only if `npm`/`npx` aren't already present)
- `typescript` and `typescript-language-server`, installed globally with npm
- Claude plugin `typescript-lsp@claude-plugins-official`, installed at startup (skipped when `claude` is not installed)

## Args

| Arg       | Default | Allowed          | Description                                                         |
| --------- | ------- | ---------------- | ------------------------------------------------------------------- |
| `version` | `26`    | `22`, `24`, `26` | Node.js major version to install (only used when Node.js is absent) |

## Provides

`node@<version>`, `npm@11`, `npx@11`, `tsc@7`

## Requirements

- `apt-get` (Debian-based workload)

## Volumes

- `/home/agent/.npm` (mode `0755`) is the npm cache, kept across sandbox re-creates.

## Network

| Phase   | Allowed hosts                                    |
| ------- | ------------------------------------------------ |
| install | `deb.debian.org`, `dhi.io`, `registry.npmjs.org` |
| runtime | `github.com`, `downloads.claude.ai`              |

## Notes

- The agent has no runtime access to the npm registry. To let it run `npm install`, add `registry.npmjs.org:443` to the runtime allow list.
