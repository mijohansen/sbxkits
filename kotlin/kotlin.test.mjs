// Run on the host with sbx installed: node --test
// Creates a sandbox with only this kit, tests it through `sbx exec`, then removes it.
// The kit takes any release matching a pattern, so only its default version is
// tested (see kitVersions in ../.development/helpers.mjs).

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitVersions } from "../.development/helpers.mjs";

describeKitVersions(import.meta.dirname, (sandbox, version) => {
	test("kotlin-lsp is linked into /usr/bin", () => {
		sandbox.assertExecutableLink(
			"/usr/bin/kotlin-lsp",
			"/opt/local/kotlin-lsp/bin/intellij-server",
		);
	});

	test("kotlin-lsp cache is writable and holds only the requested version", () => {
		const archive = sandbox.assertSingleFile(
			"/home/agent/.cache/kotlin-lsp",
			/^kotlin-server-.*\.tar\.gz$/,
		);
		const prefix = `kotlin-server-${version}`;
		assert.ok(
			archive.startsWith(prefix) && /[.-]/.test(archive[prefix.length] ?? ""),
			`${archive} is not version ${version}`,
		);
	});

	test("kotlin-lsp Claude plugin is installed", () => {
		sandbox.assertClaudePlugin("kotlin-lsp@claude-plugins-official");
	});

	test("kotlin-agent-skills Claude plugin is installed", () => {
		sandbox.assertClaudePlugin("kotlin-agent-skills@Kotlin");
	});
});
