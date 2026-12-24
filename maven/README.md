# Maven

Mixin kit that installs Apache Maven from Debian.

## What it installs

- `maven` (Debian package)

## Provides

`mvn@3`

## Requirements

- `apt-get` (Debian-based workload)
- A JDK. The Debian package pulls in the default JRE, but for a full JDK and the Java LSP combine this kit with the [java](../java) kit.

## Network

| Phase   | Allowed hosts                                  |
|---------|------------------------------------------------|
| install | `deb.debian.org`, `dhi.io`                     |
| runtime | `repo.maven.apache.org`, `repo1.maven.org`     |

## Notes

- Projects that use other repositories (company Nexus/Artifactory, Google, JitPack, …) need those hosts allowed at runtime too.
