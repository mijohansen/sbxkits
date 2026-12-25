// Run on the host with sbx installed: node --test
// Creates a sandbox with this kit and the nodejs kit it needs for npm, tests it
// through `sbx exec`, then removes it.
// Set PNPM_VERSION when the kit was built with a non-default version.

import assert from "node:assert/strict";
import { test } from "node:test";
import { useKitSandbox } from "../.test/helpers.mjs";

const PNPM_VERSION = process.env.PNPM_VERSION ?? "12";
const sandbox = useKitSandbox(import.meta.dirname, { withKits: ["nodejs"] });

test("pnpm reports the requested major version", () => {
	const output = sandbox.runOk("pnpm", ["--version"]);
	assert.ok(output.startsWith(`${PNPM_VERSION}.`), output);
});

test("pnx is available", () => {
	sandbox.assertCommandExists("pnx");
});

test("pnpm store directory is writable", () => {
	sandbox.assertWritableDir("/home/agent/.local/share/pnpm");
});
