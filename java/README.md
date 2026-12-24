# Java

Mixin kit that installs OpenJDK and the Eclipse JDT Language Server, then enables the Java LSP plugin for Claude Code.

## What it installs

- `openjdk-<version>-jdk-headless` from Debian
- [Eclipse JDT LS](https://github.com/eclipse-jdtls/eclipse.jdt.ls) (latest snapshot) in `/opt/local/jdtls`, linked as `/usr/bin/jdtls`
- `python3`, if it's missing (the `jdtls` launcher is a Python script)
- Claude plugin `jdtls-lsp@claude-plugins-official`, installed at startup

## Args

| Arg       | Default | Allowed    | Description             |
|-----------|---------|------------|-------------------------|
| `version` | `25`    | `21`, `25` | OpenJDK major version to install |

## Provides

`java@<version>`, `javac@<version>`, `jdtls`

## Requirements

- `apt-get` (Debian-based workload)

## Network

| Phase   | Allowed hosts                                     |
|---------|---------------------------------------------------|
| install | `deb.debian.org`, `dhi.io`, `download.eclipse.org` |
| runtime | `github.com`, `downloads.claude.ai`               |

## Notes

- JDT LS needs Java 21 or newer, which both supported versions meet.
- The snapshot is downloaded fresh on every install, so it is not pinned.
- For Maven builds, combine this kit with the [maven](../maven) kit.
