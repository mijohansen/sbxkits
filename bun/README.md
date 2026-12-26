# Bun

Mixin kit that installs [Bun](https://bun.sh), the JavaScript and TypeScript runtime, package manager, bundler and test runner.

## What it installs

- `bun` (latest patch of the requested minor version) from Docker Hardened Images, which also provides `bunx`

## Args

| Arg       | Default | Allowed      | Description                                         |
| --------- | ------- | ------------ | --------------------------------------------------- |
| `version` | `1.4`   | `1.3`, `1.4` | Bun minor version to install (latest patch release) |

## Provides

`bun@<version>`, `bunx@<version>`

## Requirements

- `apt-get` (Debian-based workload)

## Volumes

- `/home/agent/.bun/install/cache` is Bun's global package cache, kept across sandbox re-creates.

## Network

| Phase   | Allowed hosts              |
| ------- | -------------------------- |
| install | `deb.debian.org`, `dhi.io` |

## Notes

- Bun doesn't need Node.js. For the TypeScript Language Server and the Claude Code TypeScript LSP plugin, combine this kit with the [nodejs](../nodejs) kit.
- The agent has no runtime access to the npm registry. To let it run `bun install`, add `registry.npmjs.org` (or `*.npmjs.org`) to the runtime allow list.
