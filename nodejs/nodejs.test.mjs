// Run on the host with sbx installed: node --test
// For every Node.js version the kit accepts, creates a sandbox with only this
// kit, tests it through `sbx exec`, then removes it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitVersions } from "../.development/helpers.mjs";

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
});
