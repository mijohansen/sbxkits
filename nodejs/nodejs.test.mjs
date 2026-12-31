// Run on the host with sbx installed: node --test
// For every Node.js version the kit accepts (with the default npm package
// manager), and for every other package manager (with the default Node.js
// version), creates a sandbox with only this kit, tests it through `sbx exec`,
// then removes it.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
	describeKitArg,
	describeKitVersions,
} from "../.development/helpers.mjs";

describeKitVersions(import.meta.dirname, (sandbox, version) => {
	test("node reports the requested major version", () => {
		const output = sandbox.runOk("node", ["--version"]);
		assert.ok(output.startsWith(`v${version}.`), output);
	});

	test("npm reports major version 11", () => {
		const output = sandbox.runOk("npm", ["--version"]);
		assert.ok(output.startsWith("11."), output);
	});

	test("npx is available", () => {
		sandbox.assertCommandExists("npx");
	});

	test("tsc reports major version 7", () => {
		const output = sandbox.runOk("tsc", ["--version"]);
		assert.ok(output.startsWith("Version 7."), output);
	});

	test("typescript-language-server runs", () => {
		sandbox.runOk("typescript-language-server", ["--version"]);
	});

	test("npm cache directory is writable", () => {
		sandbox.assertWritableDir("/home/agent/.npm");
	});

	test("typescript-lsp Claude plugin is installed", () => {
		sandbox.assertClaudePlugin("typescript-lsp@claude-plugins-official");
	});

	test("package manager caches point into the npm cache mount", () => {
		for (const [name, value] of Object.entries(CACHE_ENV)) {
			assert.equal(sandbox.runOk("printenv", [name]), value, name);
		}
	});

	test("no extra package manager is installed by default", () => {
		assertNotInstalled(sandbox, "pnpm", "yarn", "bun");
	});
});

/** Cache environment variables the kit sets, and their default values. */
const CACHE_ENV = {
	PNPM_CONFIG_STORE_DIR: "/home/agent/.npm/_pnpm/store",
	PNPM_CONFIG_CACHE_DIR: "/home/agent/.npm/_pnpm/cache",
	YARN_CACHE_FOLDER: "/home/agent/.npm/_yarn",
	YARN_GLOBAL_FOLDER: "/home/agent/.npm/_yarn-berry",
	BUN_INSTALL_CACHE_DIR: "/home/agent/.npm/_bun",
};

/**
 * Run a command in a fresh empty directory in the sandbox, so no project
 * config (package.json, .npmrc, .yarnrc.yml) changes what it reports.
 */
function runOutsideProject(sandbox, ...command) {
	const { status, output } = sandbox.sh(
		'cd "$(mktemp -d)" && exec "$@"',
		...command,
	);
	assert.equal(status, 0, `${command.join(" ")} exited ${status}:\n${output}`);
	return output;
}

/**
 * Major version a packageManager value pins ("pnpm@12" -> 12), or undefined
 * for a bare name, which installs the latest stable release.
 */
function pinnedMajor(value) {
	const major = value.split("@")[1];
	return major === undefined ? undefined : Number(major);
}

/**
 * Assert `output` is a stable version (no prerelease suffix) with major
 * `major`, or at least `minimum` when the value isn't pinned.
 */
function assertMajor(output, major, minimum) {
	const match = output.match(/^(\d+)\.\d+\.\d+$/);
	assert.ok(match, `not a stable version: ${output}`);
	if (major === undefined) {
		assert.ok(Number(match[1]) >= minimum, output);
	} else {
		assert.equal(Number(match[1]), major, output);
	}
}

/** Assert none of the given commands are on PATH. */
function assertNotInstalled(sandbox, ...commands) {
	for (const command of commands) {
		assert.equal(
			sandbox.commandExists(command),
			false,
			`${command} is installed`,
		);
	}
}

describeKitArg(
	import.meta.dirname,
	"packageManager",
	{ values: ["pnpm", "pnpm@11", "pnpm@12"] },
	(sandbox, value) => {
		const major = pinnedMajor(value);

		test("npm is still available", () => {
			sandbox.assertCommandExists("npm");
		});

		test(`pnpm reports ${major ? `major version ${major}` : "a stable version >= 12"}`, () => {
			assertMajor(sandbox.runOk("pnpm", ["--version"]), major, 12);
		});

		test("pnx is available", () => {
			sandbox.assertCommandExists("pnx");
		});

		test("pnpm store is in the npm cache mount", () => {
			const output = runOutsideProject(sandbox, "pnpm", "store", "path");
			assert.ok(output.startsWith("/home/agent/.npm/_pnpm/store/"), output);
		});

		test("pnpm metadata cache is in the npm cache mount", () => {
			assert.equal(
				runOutsideProject(sandbox, "pnpm", "config", "get", "cache-dir"),
				"/home/agent/.npm/_pnpm/cache",
			);
		});

		test("no other package manager is installed", () => {
			assertNotInstalled(sandbox, "yarn", "bun");
		});
	},
);

describeKitArg(
	import.meta.dirname,
	"packageManager",
	{ values: ["yarn", "yarn@1", "yarn@4"] },
	(sandbox, value) => {
		const major = pinnedMajor(value);

		test("npm is still available", () => {
			sandbox.assertCommandExists("npm");
		});

		test(`yarn reports ${major ? `major version ${major}` : "a stable version >= 4"}`, () => {
			assertMajor(sandbox.runOk("yarn", ["--version"]), major, 4);
		});

		test("yarn cache is in the npm cache mount", () => {
			const output =
				major === 1
					? runOutsideProject(sandbox, "yarn", "cache", "dir")
					: runOutsideProject(sandbox, "yarn", "config", "get", "cacheFolder");
			const expected =
				major === 1
					? "/home/agent/.npm/_yarn/"
					: "/home/agent/.npm/_yarn-berry/cache";
			assert.ok(output.startsWith(expected), output);
		});

		test("no other package manager is installed", () => {
			assertNotInstalled(sandbox, "pnpm", "bun");
		});
	},
);

describeKitArg(
	import.meta.dirname,
	"packageManager",
	{ values: ["bun"] },
	(sandbox) => {
		test("npm is still available", () => {
			sandbox.assertCommandExists("npm");
		});

		test("bun reports version 1.4", () => {
			const output = sandbox.runOk("bun", ["--version"]);
			assert.ok(output.startsWith("1.4."), output);
		});

		test("bunx is available", () => {
			sandbox.assertCommandExists("bunx");
		});

		test("bun runs TypeScript", () => {
			const output = sandbox.runOk("bun", [
				"-e",
				"const n: number = 6 * 7; console.log(n)",
			]);
			assert.equal(output, "42");
		});

		test("bun install cache is in the npm cache mount", () => {
			assert.equal(
				runOutsideProject(sandbox, "bun", "pm", "cache"),
				"/home/agent/.npm/_bun",
			);
		});

		test("no other package manager is installed", () => {
			assertNotInstalled(sandbox, "pnpm", "yarn");
		});
	},
);
