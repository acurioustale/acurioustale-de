// validate.sh and deploy.yml each hold their own copy of the pathspecs that pick
// the shell scripts to lint. Bind both copies to the tracked files: every file
// with a shell shebang must be linted, so an extensionless one like
// scripts/check can't slip past a bare '*.sh'.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

const lsFiles = (...pathspecs) =>
  execFileSync("git", ["ls-files", "-z", "--", ...pathspecs], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean);

const shellScripts = lsFiles().filter((file) =>
  /^#!.*\b(?:ba|da|k|z)?sh\b/.test(readFileSync(root + file, "utf8")),
);

for (const gate of ["validate.sh", ".github/workflows/deploy.yml"]) {
  test(`${gate} lints every tracked shell script`, () => {
    const lists = [
      ...readFileSync(root + gate, "utf8").matchAll(
        /< <\(git ls-files ('\*\.sh'[^)\n]*)\)/g,
      ),
    ];
    assert.equal(lists.length, 1, "expected exactly one shell-script list");
    const pathspecs = [...lists[0][1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    assert.deepEqual(lsFiles(...pathspecs), shellScripts);
  });
}
