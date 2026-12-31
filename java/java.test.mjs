// Run on the host with sbx installed: node --test
// For every OpenJDK version the kit accepts (without Kotlin or a build tool),
// with Kotlin enabled, and with each build tool (with the default OpenJDK
// version), creates a sandbox with only this kit, tests it through `sbx exec`,
// then removes it.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
	describeKitArg,
	describeKitVersions,
} from "../.development/helpers.mjs";

/** Cache environment variables the kit sets, and their default values. */
const CACHE_ENV = {
	MAVEN_OPTS: "-Dmaven.repo.local=/home/agent/.cache/java/m2/repository",
	MAVEN_USER_HOME: "/home/agent/.cache/java/m2",
	GRADLE_USER_HOME: "/home/agent/.cache/java/gradle",
};

/**
 * Run a shell script in a fresh empty directory in the sandbox, so no project
 * files change the result. Returns its output; asserts it exits 0.
 */
function runInEmptyDir(sandbox, script) {
	const { status, output } = sandbox.sh(`cd "$(mktemp -d)" && ${script}`);
	assert.equal(status, 0, `${script} exited ${status}:\n${output}`);
	return output;
}

/** Assert none of the given commands are on PATH. */
function assertNotInstalled(sandbox, ...commands) {
	for (const command of commands) {
		assert.equal(
			sandbox.commandExists(command),
			false,
			`${command} is installed`,
		);
	}
}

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

	test("Java trust store holds CA certificates", () => {
		// Without them every HTTPS connection from Java (Maven, Gradle) fails.
		const output = sandbox.runOk("keytool", [
			"-list",
			"-cacerts",
			"-storepass",
			"changeit",
		]);
		assert.match(output, /trustedCertEntry/);
	});

	test("python3 is available for the jdtls launcher", () => {
		sandbox.assertCommandExists("python3");
	});

	test("jdtls cache is writable and holds exactly one archive", () => {
		sandbox.assertSingleFile(
			"/home/agent/.cache/java/downloads/jdtls",
			/^jdt-language-server-.*\.tar\.gz$/,
		);
	});

	test("jdtls-lsp Claude plugin is installed", () => {
		sandbox.assertClaudePlugin("jdtls-lsp@claude-plugins-official");
	});

	test("cache mount is writable", () => {
		sandbox.assertWritableDir("/home/agent/.cache/java");
	});

	test("Maven and Gradle caches point into the cache mount", () => {
		for (const [name, value] of Object.entries(CACHE_ENV)) {
			assert.equal(sandbox.runOk("printenv", [name]), value, name);
		}
	});

	test("Kotlin and build tools are not installed by default", () => {
		assertNotInstalled(sandbox, "kotlin-lsp", "mvn", "gradle");
	});
});

describeKitArg(
	import.meta.dirname,
	"kotlin",
	{ values: ["true"] },
	(sandbox) => {
		test("jdtls is still installed", () => {
			sandbox.assertCommandExists("jdtls");
		});

		test("kotlin-lsp is linked into /usr/bin", () => {
			sandbox.assertExecutableLink(
				"/usr/bin/kotlin-lsp",
				"/opt/local/kotlin-lsp/bin/intellij-server",
			);
		});

		test("kotlin-lsp cache is writable and holds exactly one archive", () => {
			sandbox.assertSingleFile(
				"/home/agent/.cache/java/downloads/kotlin-lsp",
				/^kotlin-server-.*\.tar\.gz$/,
			);
		});

		test("kotlin-lsp Claude plugin is installed", () => {
			sandbox.assertClaudePlugin("kotlin-lsp@claude-plugins-official");
		});

		test("kotlin-agent-skills Claude plugin is installed", () => {
			sandbox.assertClaudePlugin("kotlin-agent-skills@Kotlin");
		});

		test("no build tool is installed", () => {
			assertNotInstalled(sandbox, "mvn", "gradle");
		});
	},
);

describeKitArg(
	import.meta.dirname,
	"buildTool",
	{ values: ["maven"] },
	(sandbox) => {
		test("mvn reports Maven 3", () => {
			assert.match(sandbox.runOk("mvn", ["-v"]), /Apache Maven 3\./);
		});

		test("Maven local repository is in the cache mount", () => {
			// Resolving the help plugin also checks Maven can write there.
			const output = runInEmptyDir(
				sandbox,
				"mvn -q help:evaluate -Dexpression=settings.localRepository -DforceStdout",
			);

			assert.match(output, /^\/home\/agent\/\.cache\/java\/m2\/repository*/m);
		});

		test("gradle and Kotlin are not installed", () => {
			assertNotInstalled(sandbox, "gradle", "kotlin-lsp");
		});
	},
);

/** Tests for a sandbox with Gradle `major` installed. */
function defineGradleTests(sandbox, major) {
	test(`gradle reports major version ${major}`, () => {
		const output = sandbox.runOk("gradle", ["--version", "--no-daemon"]);
		assert.match(output, new RegExp(`^Gradle ${major}\\.`, "m"));
	});

	test("Gradle user home is in the cache mount", () => {
		runInEmptyDir(
			sandbox,
			"touch settings.gradle.kts && gradle -q --no-daemon help",
		);
		assert.equal(
			sandbox.sh('test -d "$1"', "/home/agent/.cache/java/gradle/caches")
				.status,
			0,
			"gradle did not create caches/ under GRADLE_USER_HOME",
		);
	});

	test("mvn and Kotlin are not installed", () => {
		assertNotInstalled(sandbox, "mvn", "kotlin-lsp");
	});
}

// gradle is the latest stable major, currently 9.
describeKitArg(
	import.meta.dirname,
	"buildTool",
	{ values: ["gradle", "gradle@9"] },
	(sandbox) => defineGradleTests(sandbox, 9),
);

// Gradle 8 runs on Java up to 24, so it's tested with OpenJDK 21.
describeKitArg(
	import.meta.dirname,
	"buildTool",
	{ values: ["gradle@8"], version: "21" },
	(sandbox) => defineGradleTests(sandbox, 8),
);
