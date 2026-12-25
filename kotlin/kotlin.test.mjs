// Run on the host with sbx installed: node --test
// Creates a sandbox with only this kit, tests it through `sbx exec`, then removes it.
// Set KOTLIN_LSP_VERSION when the kit was built with a non-default version.

import assert from "node:assert/strict";
import { test } from "node:test";
import { useKitSandbox } from "../.test/helpers.mjs";

const KOTLIN_LSP_VERSION = process.env.KOTLIN_LSP_VERSION ?? "271.4960.0";
const sandbox = useKitSandbox(import.meta.dirname);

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
	const prefix = `kotlin-server-${KOTLIN_LSP_VERSION}`;
	assert.ok(
		archive.startsWith(prefix) && /[.-]/.test(archive[prefix.length] ?? ""),
		`${archive} is not version ${KOTLIN_LSP_VERSION}`,
	);
});

test("kotlin-lsp Claude plugin is installed", () => {
	sandbox.assertClaudePlugin("kotlin-lsp@claude-plugins-official");
});

test("kotlin-agent-skills Claude plugin is installed", () => {
	sandbox.assertClaudePlugin("kotlin-agent-skills@Kotlin");
});
