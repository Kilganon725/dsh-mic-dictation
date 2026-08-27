#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let failed = false;

function ok(message) {
  console.log("✅ " + message);
}

function fail(message) {
  failed = true;
  console.error("❌ " + message);
}

const packagePath = resolve(root, "package.json");
if (!existsSync(packagePath)) {
  fail("package.json is missing");
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(packagePath, "utf8"));

if (pkg.name !== "dsh-mic-dictation") {
  fail("package.json name should be dsh-mic-dictation");
} else {
  ok("package name is dsh-mic-dictation");
}

if (!pkg.dsh?.bundle?.patch) {
  fail("package.json must declare dsh.bundle.patch");
} else {
  const patchPath = resolve(root, pkg.dsh.bundle.patch);
  if (!existsSync(patchPath)) {
    fail("dsh.bundle.patch file is missing: " + pkg.dsh.bundle.patch);
  } else {
    const patch = readFileSync(patchPath, "utf8");
    if (!patch.includes("- insert:") || !patch.includes("dsh-mic-dictation")) {
      fail("cordis.patch.yml does not insert the plugin entry");
    } else {
      ok("cordis.patch.yml inserts the plugin entry");
    }
  }
}

if (!pkg.dsh?.client) {
  fail("package.json must declare dsh.client for the browser half");
} else {
  ok("package.json declares dsh.client");
}

const clientEntry = pkg.exports?.["./client"]?.default;
if (!clientEntry) {
  fail("package.json exports ./client is missing");
} else {
  const clientPath = resolve(root, clientEntry);
  if (!existsSync(clientPath)) {
    fail("client bundle is missing: " + clientEntry);
  } else {
    const code = readFileSync(clientPath, "utf8");
    let captured;
    const sandbox = {
      console,
      setInterval: () => 0,
      clearInterval: () => {},
      requestAnimationFrame: (fn) => fn(),
      window: {
        __ModuleLoader__: { load(def) { captured = def; } },
        SpeechRecognition: function SpeechRecognition() {},
        webkitSpeechRecognition: undefined,
        setInterval: () => 0,
        clearInterval: () => {}
      }
    };
    vm.createContext(sandbox);
    try {
      vm.runInContext(code, sandbox, { filename: clientEntry });
    } catch (error) {
      fail("client bundle failed to evaluate: " + error.message);
    }
    if (!captured || captured.id !== "dsh-mic-dictation") {
      fail("client bundle did not register the dsh-mic-dictation module");
    } else {
      const exported = captured.factory(() => ({}));
      if (typeof exported?.apply !== "function") {
        fail("client bundle must export an apply function");
      } else if (!Array.isArray(exported?.inject)) {
        fail("client bundle must export an inject array");
      } else {
        ok("client bundle registers and exports apply/inject");
      }
    }
  }
}

const hostEntry = pkg.main;
if (!hostEntry) {
  fail("package.json main is missing");
} else {
  const hostPath = resolve(root, hostEntry);
  if (!existsSync(hostPath)) {
    fail("host half is missing: " + hostEntry);
  } else {
    const hostCode = readFileSync(hostPath, "utf8");
    if (!hostCode.includes("export function apply")) {
      fail("host half must export an apply function");
    } else {
      ok("host half exports apply");
    }
  }
}

if (failed) {
  console.error("Validation failed.");
  process.exit(1);
}

console.log("All checks passed.");
