# pnpm

Mixin kit that installs the [pnpm](https://pnpm.io) package manager globally with npm.

## What it installs

- `pnpm@<version>` (also provides the `pn`, `pnx` and `pnpx` commands)

## Args

| Arg       | Default | Allowed    | Description                   |
| --------- | ------- | ---------- | ----------------------------- |
| `version` | `12`    | `11`, `12` | pnpm major version to install |

## Provides

`pnpm@<version>`, `pnx@<version>`

## Requirements

- `npm`. Combine this kit with the [nodejs](../nodejs) kit.

## Volumes

- `/home/agent/.local/share/pnpm` is the pnpm store, kept across sandbox re-creates.

## Network

None of its own. Packages come from `registry.npmjs.org`, which the [nodejs](../nodejs) kit already allows during install.

## Notes

- The agent has no runtime access to the npm registry. To let it run `pnpm install`, add `registry.npmjs.org:443` to the runtime allow list.
