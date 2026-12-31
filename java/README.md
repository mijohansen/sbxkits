# Java

Mixin kit that installs OpenJDK and the Eclipse JDT Language Server, then enables the JDT LSP plugin for Claude Code. It can also install the JetBrains [Kotlin Language Server](https://github.com/Kotlin/kotlin-lsp) with the `kotlin` arg, and Maven or Gradle with the `buildTool` arg.

## What it installs

- `openjdk-<version>-jdk-headless` (Debian package)
- Eclipse JDT Language Server (latest snapshot) in `/opt/local/jdtls`, linked as `/usr/bin/jdtls`, plus `python3` for its launcher
- Claude plugin `jdtls-lsp@claude-plugins-official`
- With `kotlin=true`:
  - Kotlin LSP `271.4960.0` (bundled runtime) in `/opt/local/kotlin-lsp`, linked as `/usr/bin/kotlin-lsp`
  - Claude plugin `kotlin-lsp@claude-plugins-official`
  - Claude marketplace `Kotlin/kotlin-agent-skills` and plugin `kotlin-agent-skills@Kotlin`
- Depending on `buildTool`:
  - `none`: nothing extra
  - `maven`: `maven` (Debian package, Maven 3)
  - `gradle`, `gradle@9`: `gradle-9` (Docker Hardened Images package, Gradle 9)
  - `gradle@8`: `gradle-8` (Docker Hardened Images package, Gradle 8). Gradle 8 runs on Java up to 24, so it needs `version=21`; with Java 25 the install stops with an error

The Claude plugins are installed at startup and skipped when `claude` is not installed.

## Args

| Arg         | Default | Allowed                                           | Description                                                 |
| ----------- | ------- | ------------------------------------------------- | ----------------------------------------------------------- |
| `version`   | `25`    | `21`, `25`                                        | OpenJDK major version to install                            |
| `kotlin`    | `false` | `false`, `true`                                   | Also install the Kotlin Language Server and Kotlin plugins  |
| `buildTool` | `none`  | `none`, `maven`, `gradle`, `gradle@8`, `gradle@9` | Build tool to install (`gradle` is the latest stable major) |

For example:

```sh
sbx create claude --kit java --kit-arg java.kotlin=true --kit-arg java.buildTool=gradle
```

## Provides

`java@<version>`, `javac@<version>`, `jdtls`

`kotlin-lsp`, `mvn` and `gradle` aren't listed in `provides`, because a kit's `provides` can't depend on an arg.

## Architectures

The Kotlin LSP installer picks the right build for the CPU:

| `uname -m`          | Archive                              |
| ------------------- | ------------------------------------ |
| `aarch64` / `arm64` | `kotlin-server-<ver>-aarch64.tar.gz` |
| `x86_64` / `amd64`  | `kotlin-server-<ver>.tar.gz`         |

Any other architecture stops the install with an error.

## Requirements

- `apt-get` (Debian-based workload)

Integrates with the [deb-cache](../deb-cache) kit: when it's in the sandbox, it installs first, so the packages this kit downloads with apt are cached.

## Volumes

`/home/agent/.cache/java` (mode `0755`) is the kit's one cache, kept across sandbox re-creates:

| Path                   | Holds                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| `downloads/jdtls`      | The JDT Language Server archive                                                                |
| `downloads/kotlin-lsp` | The Kotlin LSP archive (with `kotlin=true`)                                                    |
| `m2/repository`        | The Maven local repository                                                                     |
| `m2/wrapper`           | Maven distributions downloaded by `./mvnw`                                                     |
| `gradle`               | The Gradle user home: dependency caches, distributions downloaded by `./gradlew`, daemon state |

Each downloaded archive is checked against its published `.sha256` and fetched again if it doesn't match.

## Environment

These variables point Maven and Gradle into the cache mount. They're set whatever options you pick. Each comes from an arg, so you can change one with `--kit-arg java.<arg>=<value>`.

| Variable           | Arg              | Default                                                    | Used by                  |
| ------------------ | ---------------- | ---------------------------------------------------------- | ------------------------ |
| `MAVEN_OPTS`       | `mavenOpts`      | `-Dmaven.repo.local=/home/agent/.cache/java/m2/repository` | `mvn` and `./mvnw`       |
| `MAVEN_USER_HOME`  | `mavenUserHome`  | `/home/agent/.cache/java/m2`                               | `./mvnw` (Maven Wrapper) |
| `GRADLE_USER_HOME` | `gradleUserHome` | `/home/agent/.cache/java/gradle`                           | `gradle` and `./gradlew` |

- The Maven local repository is set through `MAVEN_OPTS` rather than `~/.m2/settings.xml`. That way it also applies to Maven versions downloaded by `./mvnw`. If you need other JVM options for Maven, set `mavenOpts` and keep `-Dmaven.repo.local=…` in it.
- Because Gradle's user home moves, Gradle reads `gradle.properties` and init scripts from `/home/agent/.cache/java/gradle`, not from `~/.gradle`.
- `JAVA_TOOL_OPTIONS` is left alone. The sandbox uses it to point Java at its proxy.

## Network

| Phase   | Allowed hosts                                                                                                                                                                                                                                |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| install | `deb.debian.org`, `dhi.io`, `download.eclipse.org`, `download.jetbrains.com`, `download-cdn.jetbrains.com`                                                                                                                                   |
| runtime | `github.com`, `downloads.claude.ai`, `mcp.kotlinlang.org`, `*.sonatype.com`, `repo.maven.apache.org`, `repo1.maven.org`, `services.gradle.org`, `release-assets.githubusercontent.com`, `plugins.gradle.org`, `plugins-artifacts.gradle.org` |

Capabilities can't depend on an arg, so the Kotlin, Maven and Gradle hosts are allowed whatever options you pick.

## Notes

- To upgrade the Kotlin LSP, change `VERSION` in the Kotlin install step of `java.yaml`. Release numbers are listed on the [Kotlin LSP releases page](https://github.com/Kotlin/kotlin-lsp/releases) (tag `kotlin-lsp/v<version>`).
- The runtime hosts above let the Gradle wrapper (`./gradlew`) download its distribution and let Maven and Gradle resolve dependencies from Maven Central and the Gradle Plugin Portal. Projects that use other repositories (company Nexus/Artifactory, Google, JitPack, …) need those hosts allowed at runtime too.
