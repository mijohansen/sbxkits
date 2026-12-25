// Run on the host with sbx installed: node --test
// Creates a sandbox with only this kit, tests it through `sbx exec`, then removes it.
// Set NODE_VERSION when the kit was built with a non-default version, or to the
// preinstalled major version when the base image already shipped Node.js.

import assert from "node:assert/strict";
import { test } from "node:test";
import { useKitSandbox } from "../.test/helpers.mjs";

const NODE_VERSION = process.env.NODE_VERSION ?? "26";
const sandbox = useKitSandbox(import.meta.dirname);

test("node reports the requested major version", () => {
	const output = sandbox.runOk("node", ["--version"]);
	assert.ok(output.startsWith(`v${NODE_VERSION}.`), output);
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
