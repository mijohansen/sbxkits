// Run on the host with sbx installed: node --test
// For every pnpm version the kit accepts, creates a sandbox with this kit and the
// nodejs kit it needs for npm, tests it through `sbx exec`, then removes it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitVersions } from "../.development/helpers.mjs";

describeKitVersions(
	import.meta.dirname,
	{ withKits: ["nodejs"] },
	(sandbox, version) => {
		test("pnpm reports the requested major version", () => {
			const output = sandbox.runOk("pnpm", ["--version"]);
			assert.ok(output.startsWith(`${version}.`), output);
		});

		test("pnx is available", () => {
			sandbox.assertCommandExists("pnx");
		});

		test("pnpm store directory is writable", () => {
			sandbox.assertWritableDir("/home/agent/.local/share/pnpm");
		});
	},
);
