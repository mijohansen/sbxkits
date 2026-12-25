# Java

Mixin kit that installs OpenJDK and the Eclipse JDT Language Server, then enables the Java LSP plugin for Claude Code.

## What it installs

- `openjdk-<version>-jdk-headless` from Debian
- [Eclipse JDT LS](https://github.com/eclipse-jdtls/eclipse.jdt.ls) (latest snapshot) in `/opt/local/jdtls`, linked as `/usr/bin/jdtls`
- `python3`, if it's missing (the `jdtls` launcher is a Python script)
- Claude plugin `jdtls-lsp@claude-plugins-official`, installed at startup (skipped when `claude` is not installed)

## Args

| Arg       | Default | Allowed    | Description                      |
| --------- | ------- | ---------- | -------------------------------- |
| `version` | `25`    | `21`, `25` | OpenJDK major version to install |

## Provides

`java@<version>`, `javac@<version>`, `jdtls`

## Requirements

- `apt-get` (Debian-based workload)

## Volumes

- `/home/agent/.cache/jdtls` is mounted from the host and holds the downloaded JDT LS archive. Sandboxes that share the mount reuse it, so it is only downloaded again when a newer snapshot is published. The cached file is checked against Eclipse's published `.sha256` and fetched again if it doesn't match.

## Network

| Phase   | Allowed hosts                                      |
| ------- | -------------------------------------------------- |
| install | `deb.debian.org`, `dhi.io`, `download.eclipse.org` |
| runtime | `github.com`, `downloads.claude.ai`                |

## Notes

- JDT LS needs Java 21 or newer, which both supported versions meet.
- JDT LS is not pinned. Each install resolves the current snapshot from `latest.txt` and reuses the cached archive if it is still the latest.
- For Maven builds, combine this kit with the [maven](../maven) kit.
