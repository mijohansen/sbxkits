# Kotlin LSP

Mixin kit that installs the JetBrains [Kotlin Language Server](https://github.com/Kotlin/kotlin-lsp) and the Kotlin plugins for Claude Code.

## What it installs

- Kotlin LSP `<version>` (bundled runtime) in `/opt/local/kotlin-lsp`, linked as `/usr/bin/kotlin-lsp`
- Claude plugin `kotlin-lsp@claude-plugins-official`
- Claude marketplace `Kotlin/kotlin-agent-skills` and plugin `kotlin-agent-skills@Kotlin`

The Claude plugins are installed at startup and skipped when `claude` is not installed.

## Args

| Arg       | Default      | Allowed                    | Description                   |
| --------- | ------------ | -------------------------- | ----------------------------- |
| `version` | `271.4960.0` | any `X.Y.Z` release number | Kotlin LSP release to install |

Release numbers are listed on the [Kotlin LSP releases page](https://github.com/Kotlin/kotlin-lsp/releases) (tag `kotlin-lsp/v<version>`).

## Provides

`kotlin-lsp@<version>`

## Architectures

The installer picks the right build for the CPU:

| `uname -m`          | Archive                              |
| ------------------- | ------------------------------------ |
| `aarch64` / `arm64` | `kotlin-server-<ver>-aarch64.tar.gz` |
| `x86_64` / `amd64`  | `kotlin-server-<ver>.tar.gz`         |

Any other architecture stops the install with an error.

## Requirements

- `apt-get` (Debian-based workload)

## Volumes

- `/home/agent/.cache/downloads` holds the downloaded archive, so re-creating a sandbox doesn't download it again. The cached file is checked against JetBrains' published `.sha256` and fetched again if it doesn't match. The language server also keeps its own caches and indexes here.

## Network

| Phase   | Allowed hosts                                                                      |
| ------- | ---------------------------------------------------------------------------------- |
| install | `deb.debian.org`, `dhi.io`, `download.jetbrains.com`, `download-cdn.jetbrains.com` |
| runtime | `github.com`, `downloads.claude.ai`, `mcp.kotlinlang.org`, `*.sonatype.com`        |

## Notes

- To upgrade, set the `version` arg or change its default in `kotlin.yaml`.
- Gradle projects may need extra runtime hosts (for example `services.gradle.org`, `plugins.gradle.org`, `repo.maven.apache.org`) so dependencies can resolve.
