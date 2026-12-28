// Run on the host with sbx installed: node --test
// For every OpenJDK version the kit accepts, creates a sandbox with only this
// kit, tests it through `sbx exec`, then removes it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitVersions } from "../.development/helpers.mjs";

describeKitVersions(import.meta.dirname, (sandbox, version) => {
	test("java reports the requested major version", () => {
		assert.match(
			sandbox.runOk("java", ["-version"]),
			new RegExp(`version "${version}[."]`),
		);
	});

	test("javac reports the requested major version", () => {
		assert.match(
			sandbox.runOk("javac", ["-version"]),
			new RegExp(`^javac ${version}([.]|$)`, "m"),
		);
	});

	test("jdtls is linked into /usr/bin", () => {
		sandbox.assertExecutableLink(
			"/usr/bin/jdtls",
			"/opt/local/jdtls/bin/jdtls",
		);
	});

	test("python3 is available for the jdtls launcher", () => {
		sandbox.assertCommandExists("python3");
	});

	test("jdtls cache is writable and holds exactly one archive", () => {
		sandbox.assertSingleFile(
			"/home/agent/.cache/jdtls",
			/^jdt-language-server-.*\.tar\.gz$/,
		);
	});

	test("jdtls-lsp Claude plugin is installed", () => {
		sandbox.assertClaudePlugin("jdtls-lsp@claude-plugins-official");
	});
});
