# Bun

Mixin kit that installs [Bun](https://bun.sh), the JavaScript and TypeScript runtime, package manager, bundler and test runner.

## What it installs

- `bun@<version>` (latest patch of the requested minor version), installed globally with npm. It also provides `bunx`

## Args

| Arg       | Default | Allowed      | Description                                         |
| --------- | ------- | ------------ | --------------------------------------------------- |
| `version` | `1.4`   | `1.3`, `1.4` | Bun minor version to install (latest patch release) |

## Provides

`bun@<version>`, `bunx@<version>`

## Requirements

- `npm`. Combine this kit with the [nodejs](../nodejs) kit.

## Volumes

- `/home/agent/.bun/install/cache` is Bun's global package cache, kept across sandbox re-creates.

## Network

None of its own. Packages come from `registry.npmjs.org`, which the [nodejs](../nodejs) kit already allows during install.

## Notes

- The npm package's postinstall script is allowed for this install only (`--allow-scripts=bun`), so it links the native Bun binary instead of a Node.js shim without changing npm's global `allow-scripts` setting.
- The agent has no runtime access to the npm registry. To let it run `bun install`, add `registry.npmjs.org:443` to the runtime allow list.
