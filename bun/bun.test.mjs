// Run on the host with sbx installed: node --test
// For every Bun version the kit accepts, creates a sandbox with this kit and the
// nodejs kit it needs for npm, tests it through `sbx exec`, then removes it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitVersions } from "../.development/helpers.mjs";

describeKitVersions(
	import.meta.dirname,
	{ withKits: ["nodejs"] },
	(sandbox, version) => {
		test("bun reports the requested version", () => {
			const output = sandbox.runOk("bun", ["--version"]);
			assert.ok(output.startsWith(`${version}.`), output);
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

		test("bun install cache directory is writable", () => {
			sandbox.assertWritableDir("/home/agent/.bun/install/cache");
		});
	},
);
