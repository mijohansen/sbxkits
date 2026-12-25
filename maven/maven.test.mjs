// Run on the host with sbx installed: node --test
// Creates a sandbox with this kit and the java kit it needs for a JDK, tests it
// through `sbx exec`, then removes it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { useKitSandbox } from "../.test/helpers.mjs";

const sandbox = useKitSandbox(import.meta.dirname, { withKits: ["java"] });

test("mvn reports Maven 3", () => {
	assert.match(sandbox.runOk("mvn", ["-v"]), /Apache Maven 3\./);
});
