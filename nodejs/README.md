# Node.js and TypeScript

Mixin kit that installs Node.js, npm, TypeScript and the TypeScript Language Server, then enables the TypeScript LSP plugin for Claude Code. It can also install [pnpm](https://pnpm.io), [Yarn](https://yarnpkg.com) or [Bun](https://bun.sh) with the `packageManager` arg.

## What it installs

- `nodejs-<version>` from Docker Hardened Images (only if `node` isn't already present)
- `npm` (only if `npm`/`npx` aren't already present)
- `typescript` and `typescript-language-server`, installed globally with npm
- Depending on `packageManager`, installed globally with npm:
  - `npm`: nothing extra
  - `pnpm`: the latest stable pnpm release (npm's `latest` tag)
  - `pnpm@11`, `pnpm@12`: the latest pnpm release of that major
  - `yarn`: the latest stable Yarn release (currently Yarn 4), from `@yarnpkg/cli-dist`
  - `yarn@1`: the latest Yarn 1 ("classic") release, from `yarn`
  - `yarn@4`: the latest Yarn 4 release, from `@yarnpkg/cli-dist`
  - `bun`: `bun@1.4` (latest patch release, also provides `bunx`)
- pnpm also provides the `pn`, `pnx` and `pnpx` commands, and Yarn provides `yarnpkg`
- Claude plugin `typescript-lsp@claude-plugins-official`, installed at startup (skipped when `claude` is not installed)

## Args

| Arg              | Default | Allowed                                                                | Description                                                         |
| ---------------- | ------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `version`        | `26`    | `24`, `26`                                                             | Node.js major version to install (only used when Node.js is absent) |
| `packageManager` | `npm`   | `npm`, `pnpm`, `pnpm@11`, `pnpm@12`, `yarn`, `yarn@1`, `yarn@4`, `bun` | Package manager to install alongside npm                            |

For example:

```sh
sbx create claude --kit nodejs --kit-arg nodejs.packageManager=pnpm
```

## Provides

`node@<version>`, `npm@11`, `npx@11`, `tsc@7`

pnpm, Yarn and Bun aren't listed in `provides`, because a kit's `provides` can't depend on an arg.

## Requirements

- `apt-get` (Debian-based workload)

Integrates with the [deb-cache](../deb-cache) kit: when it's in the sandbox, it installs first, so the packages this kit downloads with apt are cached.

## Volumes

- `/home/agent/.npm` (mode `0755`) is kept across sandbox re-creates. It holds npm's cache and, through the environment variables below, the caches of pnpm, Yarn and Bun.

## Environment

These variables point every package manager's cache into the `/home/agent/.npm` mount. They're set whichever package manager you pick. Each comes from an arg of the same purpose, so you can move a cache with `--kit-arg nodejs.<arg>=<path>`.

| Variable                | Arg                | Default                        | Used by                                            |
| ----------------------- | ------------------ | ------------------------------ | -------------------------------------------------- |
| `PNPM_CONFIG_STORE_DIR` | `pnpmStoreDir`     | `/home/agent/.npm/_pnpm/store` | pnpm 11 and 12 (package store)                     |
| `PNPM_CONFIG_CACHE_DIR` | `pnpmCacheDir`     | `/home/agent/.npm/_pnpm/cache` | pnpm 11 and 12 (metadata cache)                    |
| `YARN_CACHE_FOLDER`     | `yarnCacheFolder`  | `/home/agent/.npm/_yarn`       | Yarn 1                                             |
| `YARN_GLOBAL_FOLDER`    | `yarnGlobalFolder` | `/home/agent/.npm/_yarn-berry` | Yarn 4 (its global cache is the `cache` subfolder) |
| `BUN_INSTALL_CACHE_DIR` | `bunCacheDir`      | `/home/agent/.npm/_bun`        | Bun                                                |

pnpm 11 only reads `pnpm_config_*` variables, not `npm_config_*`, so the pnpm variables use that prefix. Yarn 4 uses its global cache by default and then ignores `YARN_CACHE_FOLDER`, so it needs `YARN_GLOBAL_FOLDER`.

## Network

| Phase   | Allowed hosts                                    |
| ------- | ------------------------------------------------ |
| install | `deb.debian.org`, `dhi.io`, `registry.npmjs.org` |
| runtime | `github.com`, `downloads.claude.ai`              |

## Notes

- The agent has no runtime access to the npm registry. To let it run `npm install`, `pnpm install`, `yarn install` or `bun install`, add `registry.npmjs.org:443` to the runtime allow list.
- pnpm normally hard-links packages from its store into `node_modules`. The store is on the mount and projects are usually on another filesystem, so pnpm copies packages instead. Installs use more disk, but nothing has to be downloaded again.
- For pnpm and Bun, the package's install scripts are allowed for that one install only (`--allow-scripts=pnpm` or `--allow-scripts=bun`). They link the native binary in place of a Node.js shim, and npm's global `allow-scripts` setting stays unchanged.
