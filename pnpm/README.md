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

| Phase   | Allowed hosts |
| ------- | ------------- |
| install | `*.npmjs.org` |

## Notes

- The agent has no runtime access to the npm registry. To let it run `pnpm install`, add `*.npmjs.org` to the runtime allow list.
