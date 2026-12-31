// Run on the host with sbx installed: node --test
// Creates a sandbox with only this kit, tests it through `sbx exec`, then
// removes it. The kit has no version arg, so it is tested once.

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitVersions } from "../.development/helpers.mjs";

describeKitVersions(import.meta.dirname, (sandbox) => {
	test("docker-clean is removed", () => {
		const { status } = sandbox.sh(
			'test ! -e "$1"',
			"/etc/apt/apt.conf.d/docker-clean",
		);
		assert.equal(status, 0, "/etc/apt/apt.conf.d/docker-clean still exists");
	});

	test("apt and apt-get keep downloaded packages", () => {
		const output = sandbox.runOk("apt-config", ["dump"]);
		assert.match(output, /^APT::Keep-Downloaded-Packages "true";$/m);
		assert.match(
			output,
			/^Binary::apt::APT::Keep-Downloaded-Packages "true";$/m,
		);
	});

	test("package cache directory exists", () => {
		const { status } = sandbox.sh('test -d "$1"', "/var/cache/apt/archives");
		assert.equal(status, 0, "/var/cache/apt/archives is not a directory");
	});
});
