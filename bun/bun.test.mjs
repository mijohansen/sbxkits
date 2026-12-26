// Run on the host with sbx installed: node --test
// Creates a sandbox with this kit and the nodejs kit it needs for npm, tests it
// through `sbx exec`, then removes it.
// Set BUN_VERSION when the kit was built with a non-default version.

import assert from "node:assert/strict";
import { test } from "node:test";
import { useKitSandbox } from "../.test/helpers.mjs";

const BUN_VERSION = process.env.BUN_VERSION ?? "1.4";
const sandbox = useKitSandbox(import.meta.dirname, { withKits: ["nodejs"] });

test("bun reports the requested version", () => {
	const output = sandbox.runOk("bun", ["--version"]);
	assert.ok(output.startsWith(`${BUN_VERSION}.`), output);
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
