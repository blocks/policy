/**
 * Packs @blocks/policy once and proves the same tarball works outside the
 * workspace: each fixture under fixtures/ is copied to a fresh temp directory
 * outside the repo (no workspace links and no access to the repo's
 * node_modules), installs the tarball, and runs it.
 *
 *   node-consumer  index.mjs under Node; types.ts typechecked with
 *                  moduleResolution "nodenext" and "bundler"
 *   bun-consumer   policy.test.ts under `bun test`
 *
 *   bun run pack:check            pack, check the tarball, run the consumers
 *   bun run pack:check --keep     leave the temp directories for inspection
 *   bun run pack                  pack, check and record only (no consumers)
 *
 * Writes .pack/blocks-policy-<version>.tgz and .pack/pack.json with the
 * tarball's SHA-256, the Git revision it was packed from, whether the tree
 * was clean, its file list and its packed and unpacked size.
 */
import { $ } from "bun";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));
const packageDir = join(repo, "packages/policy");
const outDir = join(repo, ".pack");
const keep = process.argv.includes("--keep");

/** The tarball holds these files and nothing else. */
const EXPECTED_FILES = ["CHANGELOG.md", "LICENSE", "README.md", "dist/index.d.ts", "dist/index.js", "package.json"];
/** Manifest fields that would install or run something alongside the package. */
const FORBIDDEN_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies", "bundleDependencies", "bundledDependencies"];
const INSTALL_SCRIPTS = ["preinstall", "install", "postinstall", "prepare"];
/** The TypeScript the node consumer typechecks with: the repo's, and new enough for NoInfer (5.4+). */
const TYPESCRIPT = "5.9.3";

const fail = (message: string): never => {
  throw new Error(message);
};
const isInside = (child: string, parent: string) => {
  const path = relative(parent, child);
  return path === "" || (!path.startsWith("..") && !path.startsWith(sep));
};

await $`bunx turbo run build --filter=@blocks/policy --output-logs=errors-only`.cwd(repo);

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
await $`bun pm pack --destination ${outDir} --quiet`.cwd(packageDir);
const manifest = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
const tarballName = `blocks-policy-${manifest.version}.tgz`;
const tarball = join(outDir, tarballName);
if (!existsSync(tarball)) fail(`Expected ${tarball}`);

const sha256 = new Bun.CryptoHasher("sha256").update(readFileSync(tarball)).digest("hex");
const gitSha = (await $`git rev-parse HEAD`.cwd(repo).text()).trim();
const clean = (await $`git status --porcelain`.cwd(repo).text()).trim() === "";

// The file list, exactly. Every entry counts, so a stray directory or link fails too.
const entries = (await $`tar -tzf ${tarball}`.text()).trim().split("\n").sort();
const files = entries.map((entry) => entry.replace(/^package\//, "")).sort();
if (entries.some((entry) => !entry.startsWith("package/")) || JSON.stringify(files) !== JSON.stringify(EXPECTED_FILES)) {
  fail(`The tarball must contain exactly\n  ${EXPECTED_FILES.join("\n  ")}\nbut contains\n  ${entries.join("\n  ")}`);
}

// The manifest as packed, which is what npm installs.
const unpacked = mkdtempSync(join(tmpdir(), "blocks-policy-unpacked-"));
let unpackedBytes = 0;
let packedManifest: Record<string, unknown>;
const packedFiles = new Map<string, Buffer>();
try {
  await $`tar -xzf ${tarball} -C ${unpacked}`;
  for (const file of files) {
    const path = join(unpacked, "package", file);
    unpackedBytes += statSync(path).size;
    packedFiles.set(file, readFileSync(path));
  }
  packedManifest = JSON.parse(readFileSync(join(unpacked, "package/package.json"), "utf8"));
} finally {
  rmSync(unpacked, { recursive: true, force: true });
}
if (packedManifest.name !== manifest.name || packedManifest.version !== manifest.version) {
  fail(`The packed manifest is ${packedManifest.name}@${packedManifest.version}, not ${manifest.name}@${manifest.version}`);
}
for (const field of FORBIDDEN_FIELDS) {
  if (packedManifest[field] !== undefined) fail(`The packed package.json must not have "${field}"`);
}
const scripts = (packedManifest.scripts ?? {}) as Record<string, unknown>;
for (const script of INSTALL_SCRIPTS) {
  if (scripts[script] !== undefined) fail(`The packed package.json must not have an "${script}" script`);
}

const record: Record<string, unknown> = {
  name: manifest.name,
  version: manifest.version,
  tarball: tarballName,
  sha256,
  gitSha,
  clean,
  files,
  packedBytes: statSync(tarball).size,
  unpackedBytes,
};
const writeRecord = () => writeFileSync(join(outDir, "pack.json"), `${JSON.stringify(record, null, 2)}\n`);
writeRecord();
console.log(`Packed ${tarballName}\n  sha256 ${sha256}\n  from ${gitSha}${clean ? "" : " (uncommitted changes)"}`);
console.log(`  ${files.length} files, ${record.packedBytes} B packed, ${unpackedBytes} B unpacked`);
console.log("  manifest has no dependencies, peer, optional or bundled dependencies, or install scripts");

if (process.argv.includes("--pack-only")) process.exit(0);

const root = realpathSync(mkdtempSync(join(tmpdir(), "blocks-policy-consumers-")));
if (isInside(root, realpathSync(repo))) fail(`The consumers must live outside the repo, but ${root} is inside it. Set TMPDIR elsewhere.`);
const nodeVersion = (await $`node --version`.text()).trim();
try {
  cpSync(tarball, join(root, "blocks-policy.tgz"));
  for (const name of ["node-consumer", "bun-consumer"]) {
    const dir = join(root, name);
    cpSync(join(repo, "fixtures", name), dir, { recursive: true });
    console.log(`\n${name}: installing the tarball in ${dir}`);
    await $`bun install --no-save`.cwd(dir).quiet();

    // The package must be the tarball's files, installed in the consumer, not a link to the workspace.
    const installed = join(dir, "node_modules/@blocks/policy");
    if (!isInside(realpathSync(installed), dir)) fail(`${installed} resolves to ${realpathSync(installed)}, outside the consumer`);
    for (const [file, bytes] of packedFiles) {
      if (!readFileSync(join(installed, file)).equals(bytes)) fail(`${installed}/${file} differs from the tarball's`);
    }
    console.log(`${name}: installed ${manifest.name}@${manifest.version} matches the tarball`);

    if (name === "node-consumer") {
      await $`node index.mjs`.cwd(dir);
      const tsc = join(dir, "node_modules/.bin/tsc");
      const tscVersion = (await $`${tsc} --version`.cwd(dir).text()).trim();
      if (tscVersion !== `Version ${TYPESCRIPT}`) fail(`${name} has TypeScript ${tscVersion}, expected ${TYPESCRIPT}`);
      for (const mode of ["nodenext", "bundler"]) {
        await $`${tsc} -p tsconfig.${mode}.json`.cwd(dir);
        console.log(`${name}: types.ts typechecks with moduleResolution "${mode}" (TypeScript ${TYPESCRIPT}, skipLibCheck off)`);
      }
    } else {
      await $`bun test`.cwd(dir);
    }
  }
} finally {
  if (keep) console.log(`\nKept consumers in ${root}`);
  else rmSync(root, { recursive: true, force: true });
}

record.consumers = { node: nodeVersion, bun: Bun.version, typescript: TYPESCRIPT };
writeRecord();
console.log(`\nPacked consumers passed under Node ${nodeVersion} and Bun ${Bun.version} with ${tarballName} (sha256 ${sha256})`);
