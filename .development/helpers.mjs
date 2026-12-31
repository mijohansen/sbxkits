// Shared helpers for the kit tests (<kit>/<kit>.test.mjs).
//
// Tests run on the host (where `sbx` is installed) and check the kit from the
// outside: each test file creates a sandbox containing its kit (plus any kits it
// depends on, and the deb-cache kit, see DEFAULT_KITS), runs every check
// through `sbx exec`, and removes the sandbox again.
//
// Each kit is tested once per version it accepts (see kitVersions), each
// version in its own sandbox and its own suite:
//
//   import { describeKitVersions } from "../.development/helpers.mjs";
//   describeKitVersions(import.meta.dirname, (sandbox, version) => {
//     test("node runs", () => sandbox.runOk("node", ["--version"]));
//   });
//   describeKitVersions(import.meta.dirname, { withKits: ["nodejs"] }, (sandbox, version) => { … });
//
// Other args are tested the same way with describeKitArg, one sandbox per value
// (the kit's remaining args keep their defaults):
//
//   describeKitArg(import.meta.dirname, "packageManager", (sandbox, value) => { … });

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { after, before, describe } from "node:test";

// `sbx exec` exit status when the command could not be run at all
// (for example the sandbox does not exist).
const SBX_EXEC_FAILED = 125;

/** Run a command on the host and return its exit status and combined output. */
function hostRun(cmd, args, options = {}) {
	const r = spawnSync(cmd, args, {
		encoding: "utf8",
		maxBuffer: 64 * 1024 * 1024,
		...options,
	});
	if (r.error) throw r.error;
	return { status: r.status, output: (r.stdout + r.stderr).trim() };
}

/**
 * Sandbox name used for a kit's tests: one per tested version, or per tested
 * value of another arg when `arg` is given.
 */
export function kitSandboxName(kitDir, version, arg) {
	const name = `sbxkit-test-${basename(resolve(kitDir))}`;
	if (arg !== undefined) {
		const [argName, value] = arg;
		return `${name}-${argName}-${value}`
			.toLowerCase()
			.replace(/[^a-z0-9-]+/g, "-");
	}
	return version === undefined
		? name
		: `${name}-${version.replace(/[^A-Za-z0-9]+/g, "-")}`;
}

/** Strip matching surrounding quotes from a YAML scalar. */
function unquote(value) {
	return value.trim().replace(/^(["'])(.*)\1$/, "$2");
}

/**
 * Values to test a kit arg with, read from the `argName` arg in
 * <kit>/<kit>.yaml: every value of its `enum`, or only its `default` when it
 * takes a pattern. Returns undefined when the kit has no such arg.
 * Expects the layout the kits use: a top-level `args:` map indented by two
 * spaces, and a flow-style enum (`enum: ["1", "2"]`).
 */
export function kitArgValues(kitDir, argName) {
	const dir = resolve(kitDir);
	const kit = basename(dir);
	const yaml = readFileSync(join(dir, `${kit}.yaml`), "utf8");
	const args = yaml.match(/^args:\n((?:[ \t]+.*\n|[ \t]*\n)*)/m)?.[1];
	const arg = args?.match(
		new RegExp(`^ {2}${argName}:\\n((?: {4}.*\\n)*)`, "m"),
	)?.[1];
	if (arg === undefined) return undefined;
	const enumValues = arg.match(/^ {4}enum:\s*\[(.*)\]/m)?.[1];
	if (enumValues !== undefined) {
		const values = enumValues.split(",").map(unquote).filter(Boolean);
		assert.ok(values.length > 0, `${kit}.yaml: empty ${argName} enum`);
		return values;
	}
	const fallback = arg.match(/^ {4}default:\s*(.+)$/m)?.[1];
	assert.ok(
		fallback,
		`${kit}.yaml: ${argName} arg has neither enum nor default`,
	);
	return [unquote(fallback)];
}

/**
 * Versions to test a kit with: kitArgValues(kitDir, "version").
 * Returns [undefined] when the kit has no `version` arg (the kit is tested
 * once, without --kit-arg).
 */
export function kitVersions(kitDir) {
	return kitArgValues(kitDir, "version") ?? [undefined];
}

/**
 * Kits added to every test sandbox.
 * deb-cache keeps downloaded .deb packages on a host mount, so apt doesn't
 * download them again for every sandbox the tests create. Kits that install
 * with apt list it under `integrates`, which makes it install before them.
 */
export const DEFAULT_KITS = ["deb-cache"];

/**
 * Create a claude sandbox containing the kit in `kitDir`, plus DEFAULT_KITS
 * and any kits it depends on listed in `withKits` (sibling folder names,
 * e.g. ["nodejs"]).
 * When `version` is given, it is passed to the kit as its `version` arg.
 * When `arg` ([name, value]) is given, it is passed to the kit as that arg.
 * Equivalent to, from the repo root:
 *   sbx create claude --kit deb-cache [--kit <dep> ...] --kit <kit> \
 *     [--kit-arg <kit>.version=<version>] [--kit-arg <kit>.<name>=<value>] \
 *     --name <kitSandboxName>
 * Returns the sandbox name.
 */
export function createKitSandbox(kitDir, { withKits = [], version, arg } = {}) {
	const dir = resolve(kitDir);
	const kit = basename(dir);
	const name = kitSandboxName(dir, version, arg);
	const kits = [...new Set([...DEFAULT_KITS, ...withKits, kit])];
	const kitArgs = kits.flatMap((k) => ["--kit", k]);
	if (version !== undefined) {
		kitArgs.push("--kit-arg", `${kit}.version=${version}`);
	}
	if (arg !== undefined) {
		kitArgs.push("--kit-arg", `${kit}.${arg[0]}=${arg[1]}`);
	}
	kitArgs.push("--pull", `missing`);
	const { status, output } = hostRun(
		"sbx",
		["create", "claude", ...kitArgs, "--name", name],
		{ cwd: dirname(dir) },
	);
	assert.equal(status, 0, `sbx create for ${kit} exited ${status}:\n${output}`);
	return name;
}

/** Remove a sandbox, running or not. Does nothing if it doesn't exist. */
export function removeSandbox(name) {
	hostRun("sbx", ["rm", "--force", name]);
}

/**
 * Register before/after hooks that give the calling test file (or suite) a
 * fresh sandbox with the kit in `kitDir` (plus `withKits`, `version` and
 * `arg`, see createKitSandbox). Any leftover sandbox with the same name
 * is removed before creating, and the sandbox is removed after the tests.
 * Returns a Sandbox; its methods can be used once the tests start.
 */
export function useKitSandbox(kitDir, options = {}) {
	const sandbox = new Sandbox(
		kitSandboxName(kitDir, options.version, options.arg),
	);
	before(() => {
		removeSandbox(sandbox.name);
		createKitSandbox(kitDir, options);
	});
	after(() => removeSandbox(sandbox.name));
	return sandbox;
}

/**
 * Parameterized kit tests: for every version in kitVersions(kitDir), open a
 * suite "<kit> <version>" with its own sandbox (see useKitSandbox) and call
 * `define(sandbox, version)` inside it to register that version's tests.
 * `options` (optional) takes `withKits`, as for createKitSandbox.
 * The suites run one after another; set KIT_VERSIONS (comma-separated) to
 * test only those versions of every kit that accepts them.
 */
export function describeKitVersions(kitDir, options, define) {
	if (typeof options === "function") [options, define] = [{}, options];
	const kit = basename(resolve(kitDir));
	const only = process.env.KIT_VERSIONS?.split(",").map((v) => v.trim());
	for (const version of kitVersions(kitDir)) {
		const skip =
			only !== undefined && version !== undefined && !only.includes(version);
		describe(version === undefined ? kit : `${kit} ${version}`, {
			skip,
		}, () => {
			const sandbox = useKitSandbox(kitDir, { ...options, version });
			define(sandbox, version);
		});
	}
}

/**
 * Parameterized tests for a non-version arg: for every value in
 * kitArgValues(kitDir, argName), open a suite "<kit> <argName>=<value>" with
 * its own sandbox (see useKitSandbox) where only that arg is set, and call
 * `define(sandbox, value)` inside it to register that value's tests.
 * `options` (optional) takes `withKits` and `version`, as for
 * createKitSandbox, and `values` to test only some of the arg's values.
 */
export function describeKitArg(kitDir, argName, options, define) {
	if (typeof options === "function") [options, define] = [{}, options];
	const { values, ...sandboxOptions } = options;
	const kit = basename(resolve(kitDir));
	const allowed = kitArgValues(kitDir, argName);
	assert.ok(allowed, `${kit}.yaml has no ${argName} arg`);
	for (const value of values ?? allowed) {
		assert.ok(
			allowed.includes(value),
			`${kit}.yaml: ${argName} does not accept ${value}`,
		);
		const suffix =
			sandboxOptions.version === undefined
				? ""
				: ` (version ${sandboxOptions.version})`;
		describe(`${kit} ${argName}=${value}${suffix}`, () => {
			const sandbox = useKitSandbox(kitDir, {
				...sandboxOptions,
				arg: [argName, value],
			});
			define(sandbox, value);
		});
	}
}

/** Runs commands and assertions inside a sandbox through `sbx exec`. */
export class Sandbox {
	constructor(name) {
		this.name = name;
	}

	/** Run a command in the sandbox and return its exit status and combined output. */
	run(cmd, args = []) {
		const result = hostRun("sbx", [
			"exec",
			"--no-progress",
			this.name,
			"--",
			cmd,
			...args,
		]);
		if (result.status === SBX_EXEC_FAILED) {
			throw new Error(
				`sbx exec could not run ${cmd} in ${this.name}:\n${result.output}`,
			);
		}
		return result;
	}

	/** Run a command in the sandbox, assert it exits 0, and return its output. */
	runOk(cmd, args = []) {
		const { status, output } = this.run(cmd, args);
		assert.equal(
			status,
			0,
			`${cmd} ${args.join(" ")} exited ${status}:\n${output}`,
		);
		return output;
	}

	/** Run a shell script in the sandbox; extra args become $1, $2, … */
	sh(script, ...args) {
		return this.run("sh", ["-c", script, "sh", ...args]);
	}

	/** True when `name` resolves on PATH inside the sandbox. */
	commandExists(name) {
		return this.sh('command -v "$1"', name).status === 0;
	}

	assertCommandExists(name) {
		assert.ok(this.commandExists(name), `${name} not found on PATH`);
	}

	assertWritableDir(path) {
		const { status } = this.sh('test -d "$1" && test -w "$1"', path);
		assert.equal(status, 0, `${path} is not a writable directory`);
	}

	/** Assert `link` is a symlink to `target` and that the target is executable. */
	assertExecutableLink(link, target) {
		assert.equal(this.runOk("readlink", [link]), target);
		const { status } = this.sh('test -x "$1"', target);
		assert.equal(status, 0, `${target} is not executable`);
	}

	/**
	 * Assert `dir` is writable and holds exactly one file matching `pattern`.
	 * Returns the file name.
	 */
	assertSingleFile(dir, pattern) {
		this.assertWritableDir(dir);
		const matches = this.runOk("ls", ["-1A", dir])
			.split("\n")
			.filter((f) => pattern.test(f));
		assert.equal(
			matches.length,
			1,
			`expected one file matching ${pattern} in ${dir}, found: ${matches.join(", ")}`,
		);
		return matches[0];
	}

	/** Assert a Claude Code plugin (`name@marketplace`) is installed. */
	assertClaudePlugin(plugin) {
		const output = this.runOk("claude", ["plugin", "list"]);
		assert.ok(output.includes(plugin), output);
	}
}
