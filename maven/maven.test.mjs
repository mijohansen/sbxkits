// Run on the host with sbx installed: node --test
// Creates a sandbox with this kit and the java kit it needs for a JDK, tests it
// through `sbx exec`, then removes it. The kit has no version arg, so it is
// tested once.

import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitVersions } from "../.development/helpers.mjs";

describeKitVersions(import.meta.dirname, { withKits: ["java"] }, (sandbox) => {
	test("mvn reports Maven 3", () => {
		assert.match(sandbox.runOk("mvn", ["-v"]), /Apache Maven 3\./);
	});
});
