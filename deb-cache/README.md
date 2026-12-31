# Debian package cache

Mixin kit that keeps the Debian packages apt downloads on a host mount, so a sandbox that installs the same packages again doesn't download them again. The kit tests add it to every sandbox they create (see `DEFAULT_KITS` in [`.development/helpers.mjs`](../.development/helpers.mjs)), which makes repeated test runs faster.

## What it does

- Removes `/etc/apt/apt.conf.d/docker-clean`, the hook in Docker's Debian images that deletes downloaded packages after every install
- Writes `/etc/apt/apt.conf.d/99keep-downloaded-packages`, so the `apt` command keeps downloaded packages as well (`apt-get` already does by default)

Both happen in an install step, not as lifecycle `files`, because files are only written at sandbox start, after the other kits' install steps have run.

## Provides

`deb-cache`

Kits that install packages with apt list it under `integrates`:

```yaml
integrates:
  - deb-cache
```

`integrates` is an optional dependency. With deb-cache in the sandbox, its install step runs before the kit's, so the kit's packages are cached. Without it, the kit installs as usual. The [java](../java) and [nodejs](../nodejs) kits do this.

## Requirements

- `apt` (Debian-based workload)

## Volumes

- `/var/cache/apt/archives` holds the downloaded `.deb` files, kept across sandbox re-creates.

## Network

None of its own.

## Notes

- Only downloads are cached. Each kit still runs `apt-get update` and installs the packages, but apt finds the matching `.deb` in the cache and doesn't download it again.
- apt only reuses a cached file when it matches the version and checksum in the current package lists, so a stale cache is never installed. Old versions stay in the mount until you remove them (for example with `apt-get autoclean` in a sandbox).
