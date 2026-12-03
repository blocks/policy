// Checks the built package from a plain Node or Bun process, importing it by
// name. Run with `node` and with `bun`. It fails when:
//
//   1. dist exports any value other than the five below, or any type other
//      than ActionOf and CurrentUserData;
//   2. the manifest has a dependency, a peer dependency, an install script or
//      `engines`, or devDependencies other than typescript and @types/bun;
//   3. the entry is over 1 kB minified and gzipped (minified by Bun's bundler).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import ts from "typescript";

const root = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const sorted = (names) => [...names].sort();

const VALUES = ["CurrentUser", "NotAuthorizedError", "Policy", "authorize", "can"];
const TYPES = ["ActionOf", "CurrentUserData"];
const BUDGET = 1024;

// 1. Exports, at runtime and in the declarations.
const entry = join(root, manifest.exports["."].default);
const declarations = join(root, manifest.exports["."].types);
const runtime = await import(manifest.name);
assert.deepEqual(sorted(Object.keys(runtime)), VALUES, "dist exports these values only");

const program = ts.createProgram([declarations], { noEmit: true, skipLibCheck: true, types: [] });
const checker = program.getTypeChecker();
const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(declarations));
assert.ok(moduleSymbol, `${declarations} is not a module`);
const declared = checker.getExportsOfModule(moduleSymbol);
const isValue = (symbol) => {
  const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  return (target.flags & ts.SymbolFlags.Value) !== 0;
};
assert.deepEqual(sorted(declared.filter(isValue).map((s) => s.name)), VALUES, "dist declares these values only");
assert.deepEqual(sorted(declared.filter((s) => !isValue(s)).map((s) => s.name)), TYPES, "dist declares these types only");

// 2. Nothing installs alongside the package and nothing runs on install.
for (const key of ["dependencies", "peerDependencies", "optionalDependencies", "bundleDependencies", "bundledDependencies"]) {
  assert.equal(manifest[key], undefined, `package.json must not have "${key}"`);
}
for (const script of ["preinstall", "install", "postinstall", "prepare"]) {
  assert.equal(manifest.scripts?.[script], undefined, `package.json must not have an "${script}" script`);
}
// The output is plain ES2022 for every runtime, so it names none.
assert.equal(manifest.engines, undefined, 'package.json must not have "engines"');
assert.deepEqual(sorted(Object.keys(manifest.devDependencies ?? {})), ["@types/bun", "typescript"], "devDependencies are typescript and @types/bun only");

// 3. The size budget. Under Node, `bun` comes from PATH (the repo pins it).
const bun = typeof Bun === "undefined" ? "bun" : process.execPath;
const minified = execFileSync(bun, ["build", entry, "--minify", "--format=esm"]);
const size = gzipSync(minified).length;
assert.ok(size <= BUDGET, `${entry} is ${size} B minified and gzipped, over the ${BUDGET} B budget`);

const where = typeof Bun === "undefined" ? `node ${process.version}` : `bun ${Bun.version}`;
console.log(`${where}: exports match, manifest has no dependencies, entry is ${size} B min+gz (budget ${BUDGET} B)`);
