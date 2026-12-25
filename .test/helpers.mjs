// Shared helpers for the kit tests (<kit>/<kit>.test.mjs).
//
// Tests run on the host (where `sbx` is installed) and check the kit from the
// outside: each test file creates a sandbox containing its kit (plus any kits it
// depends on), runs every check through `sbx exec`, and removes the sandbox again.
//
//   import { useKitSandbox } from "../.test/helpers.mjs";
//   const sandbox = useKitSandbox(import.meta.dirname);
//   const sandbox = useKitSandbox(import.meta.dirname, { withKits: ["java"] });
//   test("node runs", () => sandbox.runOk("node", ["--version"]));

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { basename, dirname, resolve } from "node:path";
import { after, before } from "node:test";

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

/** Sandbox name used for a kit's tests. */
export function kitSandboxName(kitDir) {
	return `sbxkit-test-${basename(resolve(kitDir))}`;
}

/**
 * Create a shell sandbox containing the kit in `kitDir`, plus any kits it
 * depends on listed in `withKits` (sibling folder names, e.g. ["nodejs"]).
 * Equivalent to, from the repo root:
 *   sbx create shell [--kit <dep> ...] --kit <kit> --name sbxkit-test-<kit>
 * Returns the sandbox name.
 */
export function createKitSandbox(kitDir, { withKits = [] } = {}) {
	const dir = resolve(kitDir);
	const kit = basename(dir);
	const name = kitSandboxName(dir);
	const kitArgs = [...withKits, kit].flatMap((k) => ["--kit", k]);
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
 * Register before/after hooks that give the calling test file a fresh sandbox
 * with the kit in `kitDir` (plus `withKits`, see createKitSandbox). Any
 * leftover sandbox with the same name is removed before creating, and the
 * sandbox is removed after the tests.
 * Returns a Sandbox; its methods can be used once the tests start.
 */
export function useKitSandbox(kitDir, options = {}) {
	const sandbox = new Sandbox(kitSandboxName(kitDir));
	before(() => {
		removeSandbox(sandbox.name);
		createKitSandbox(kitDir, options);
	});
	after(() => removeSandbox(sandbox.name));
	return sandbox;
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
