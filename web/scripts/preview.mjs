/**
 * Previews of any commit, built the way CI builds it, and the release of the one that was approved.
 *
 *   npm run stage -- build [ref]          build ref (default main) into previews/<name>/ at the repository root,
 *                                         from a temporary worktree checked out with LF line endings, as CI does
 *   npm run stage -- open [name] [--port N] [--no-browser]
 *                                         serve a preview at http://127.0.0.1:<port>/ (and open the browser)
 *   npm run stage -- list                 the previews, their commits and the approved one
 *   npm run stage -- approve <name>       choose the preview to publish
 *   npm run stage -- publish [--yes]      push the approved commit (and its tags) to myz303 and the mirror, wait
 *                                         for the deployment and compare the live site with the preview
 *                                         (without --yes it only says what it would do)
 *   npm run stage -- verify <name> [--url URL] [--full]
 *                                         compare the live site with a preview, file by file
 *   npm run stage -- remove <name>
 *
 * The working copy is never touched: a preview is built in its own worktree, with its own `npm ci` (a link to this
 * checkout's node_modules would put that folder's path in the source maps and so change every bundle's name), and
 * copied to previews/ (ignored by git). Built this way it is CI's build of the same commit, byte for byte.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { serve } from "./serve.mjs";

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = resolve(WEB, "..");
const PREVIEWS = join(REPO, "previews");
const APPROVED = join(PREVIEWS, "approved.json");
export const SITE = "https://itumekanik.github.io/myz303/";
const PUBLISH = "myz303"; // the remote whose main GitHub Pages publishes
const MIRROR = "origin"; // gets the same pushes, runs no jobs
const ARCHIVE = "ai-learning-path.zip";

// ---------------------------------------------------------------------------------------------------------------
// Pure helpers (unit tested)

/** A folder name for a ref: letters, digits, dot, dash and underscore. */
export const safeName = (ref) => ref.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "ref";

/** The files compared with the live site: no source maps, no ZIP (checked by site_release.py), data only with full. */
export function comparedFiles(files, full = false) {
  return Object.keys(files)
    .filter((f) => f !== ARCHIVE && f !== ".nojekyll" && !f.endsWith(".map") && f !== "preview.json") // Pages does not serve .nojekyll
    .filter((f) => full || !(f.startsWith("data/") || f.startsWith("vendor/")))
    .sort();
}

/** Differences between two { path: sha256 } maps over the given paths: [{ path, expected, actual }]. */
export function differences(expected, actual, paths) {
  return paths.filter((p) => expected[p] !== actual[p]).map((p) => ({ path: p, expected: expected[p] ?? null, actual: actual[p] ?? null }));
}

/** A commit and a built abbreviation name the same commit (a prefix either way, at least 7 digits). */
export const sameCommit = (a, b) => !!a && !!b && Math.min(a.length, b.length) >= 7 && (a.startsWith(b) || b.startsWith(a));

// ---------------------------------------------------------------------------------------------------------------
// Commands

function run(cmd, args, options = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...options });
  if (r.status !== 0) {
    const detail = (r.stderr || r.stdout || "").trim();
    throw new Error(`${cmd} ${args.join(" ")} failed${detail ? `:\n${detail}` : ""}`);
  }
  return (r.stdout ?? "").trim();
}
const git = (...args) => run("git", args, { cwd: REPO });
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

function filesOf(dir) {
  const out = {};
  for (const rel of readdirSync(dir, { recursive: true })) {
    const path = join(dir, rel);
    if (!statSync(path).isFile()) continue;
    const key = rel.split(sep).join("/");
    if (key !== "preview.json") out[key] = sha256(readFileSync(path));
  }
  return out;
}

const previewDir = (name) => join(PREVIEWS, name);
function readPreview(name) {
  const file = join(previewDir(name), "preview.json");
  if (!existsSync(file)) throw new Error(`No preview "${name}". See: npm run stage -- list`);
  return JSON.parse(readFileSync(file, "utf8"));
}
function previews() {
  if (!existsSync(PREVIEWS)) return [];
  return readdirSync(PREVIEWS)
    .filter((n) => existsSync(join(PREVIEWS, n, "preview.json")))
    .map((n) => readPreview(n))
    .sort((a, b) => a.builtAt.localeCompare(b.builtAt));
}
const approved = () => (existsSync(APPROVED) ? JSON.parse(readFileSync(APPROVED, "utf8")) : null);

export function build(ref = "main", { force = false } = {}) {
  const commit = git("rev-parse", "--verify", `${ref}^{commit}`);
  const name = `${safeName(ref)}-${commit.slice(0, 7)}`;
  const dest = previewDir(name);
  if (!force && existsSync(join(dest, "preview.json")) && readPreview(name).commit === commit) {
    console.log(`Already built: ${name} (npm run stage -- build ${ref} --force builds it again)`);
    return name;
  }
  const work = mkdtempSync(join(tmpdir(), "myz303-preview-"));
  const tree = join(work, "repo");
  try {
    console.log(`Checking out ${ref} (${commit.slice(0, 12)}) with LF line endings, as CI does…`);
    git("-c", "core.autocrlf=false", "worktree", "add", "--detach", tree, commit);
    console.log("Installing the locked dependencies (npm ci, from npm's cache when it can)…");
    run("npm", ["ci", "--prefer-offline", "--no-audit", "--no-fund"], { cwd: join(tree, "web"), shell: true, stdio: "inherit" });
    console.log("Building…");
    run(process.execPath, ["scripts/build.mjs"], { cwd: join(tree, "web"), stdio: "inherit" });
    const dist = join(tree, "web", "dist");
    let packaged = false;
    if (existsSync(join(tree, "web", "tools", "site_release.py"))) {
      console.log("Packaging the offline ZIP and checking it over HTTP, as CI does…");
      run(process.env.PYTHON ?? "python", ["tools/site_release.py", "package", "--commit", commit], {
        cwd: join(tree, "web"),
        stdio: "inherit",
      });
      packaged = true;
    } else console.log("This commit predates tools/site_release.py: no ZIP in the preview.");
    rmSync(dest, { recursive: true, force: true });
    cpSync(dist, dest, { recursive: true });
    const release = existsSync(join(dest, "build.json")) ? JSON.parse(readFileSync(join(dest, "build.json"), "utf8")) : {};
    const preview = {
      name,
      ref,
      commit,
      version: release.version ?? null,
      date: release.date ?? null,
      subject: git("log", "-1", "--format=%s", commit),
      builtAt: new Date().toISOString(),
      node: process.version,
      packaged,
      files: filesOf(dest),
    };
    writeFileSync(join(dest, "preview.json"), JSON.stringify(preview, null, 2) + "\n");
    console.log(`\nPreview ${name}: ${Object.keys(preview.files).length} files in ${dest}`);
    console.log(`Open it with: npm run stage -- open ${name}`);
    return name;
  } finally {
    rmSync(work, { recursive: true, force: true });
    spawnSync("git", ["worktree", "prune"], { cwd: REPO });
  }
}

async function freePort(start) {
  for (let port = start; port < start + 50; port++) {
    try {
      const probe = await serve(tmpdir(), port);
      await new Promise((ok) => probe.close(ok));
      return port;
    } catch {
      /* in use: try the next one */
    }
  }
  throw new Error("No free port");
}

export async function open(name, { port, browser = true } = {}) {
  const preview = name ? readPreview(name) : previews().at(-1);
  if (!preview) throw new Error("No preview yet. Build one with: npm run stage -- build main");
  const dir = previewDir(preview.name);
  const chosen = port ?? (await freePort(4180));
  await serve(dir, chosen);
  const url = `http://127.0.0.1:${chosen}/`;
  console.log(`Preview ${preview.name} · ${preview.subject}`);
  console.log(`  over HTTP (as GitHub Pages serves it): ${url}`);
  console.log(`  opened from the disk (as the ZIP is):  ${pathToFileURL(join(dir, "index.html")).href}`);
  if (preview.packaged) console.log(`  the offline copy (ZIP):               ${join(dir, ARCHIVE)}`);
  console.log("Ctrl+C stops it.");
  if (browser && process.platform === "win32") spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
}

export function list() {
  const chosen = approved();
  let live = "?";
  try {
    live = git("rev-parse", "--short", `${PUBLISH}/main`);
  } catch {
    /* no such remote here */
  }
  const all = previews();
  if (!all.length) console.log("No previews. Build one with: npm run stage -- build main");
  for (const p of all) {
    const mark = chosen?.name === p.name ? "  ← approved" : "";
    console.log(
      `${p.name.padEnd(36)} ${p.version ?? "?"}  ${new Date(p.builtAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}  ${p.subject}${mark}`,
    );
  }
  console.log(`\n${PUBLISH}/main (what GitHub Pages publishes, as last fetched): ${live}`);
}

export function approve(name) {
  const p = readPreview(name);
  const record = {
    name: p.name,
    commit: p.commit,
    version: p.version,
    approvedAt: new Date().toISOString(),
    files: sha256(JSON.stringify(p.files)),
  };
  writeFileSync(APPROVED, JSON.stringify(record, null, 2) + "\n");
  console.log(`Approved ${p.name} (${p.commit.slice(0, 12)}, ${p.version ?? "?"}): npm run stage -- publish --yes publishes it.`);
}

async function fetchBytes(url) {
  const response = await fetch(url, { headers: { "cache-control": "no-cache" } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

export async function verify(name, { url = SITE, full = false } = {}) {
  const p = readPreview(name);
  const base = url.endsWith("/") ? url : url + "/";
  const fresh = `?v=${p.commit}`;
  let live = {};
  try {
    live = JSON.parse((await fetchBytes(base + "build.json" + fresh)).toString("utf8"));
  } catch (error) {
    console.log(`The live site has no build.json yet (${error.message}).`);
  }
  if (!sameCommit(p.commit, live.commit ?? "")) {
    console.log(`The live site is ${live.version ?? "?"}+${live.commit ?? "?"}, the preview ${p.version ?? "?"}+${p.commit.slice(0, 7)}.`);
    return false;
  }
  const paths = comparedFiles(p.files, full);
  const actual = {};
  for (let i = 0; i < paths.length; i += 6) {
    await Promise.all(
      paths.slice(i, i + 6).map(async (path) => {
        try {
          actual[path] = sha256(await fetchBytes(base + path + fresh));
        } catch {
          actual[path] = null;
        }
      }),
    );
  }
  const diff = differences(p.files, actual, paths);
  for (const d of diff) console.log(`  differs: ${d.path}${d.actual === null ? " (missing online)" : ""}`);
  console.log(
    diff.length
      ? `${diff.length} of ${paths.length} files differ.`
      : `The live site is the preview, file for file (${paths.length} files${full ? "" : ", data and vendor not fetched"}).`,
  );
  if (!diff.length && p.packaged) {
    // the ZIP against the pages it serves, by the tool CI uses after its own deployment
    const r = spawnSync(process.env.PYTHON ?? "python", ["tools/site_release.py", "verify", "--url", base, "--commit", p.commit], {
      cwd: WEB,
      encoding: "utf8",
    });
    console.log((r.stdout || r.stderr).trim());
    return r.status === 0;
  }
  return !diff.length;
}

export async function publish({ yes = false } = {}) {
  const chosen = approved();
  if (!chosen) throw new Error("Nothing approved. Choose a preview with: npm run stage -- approve <name>");
  const p = readPreview(chosen.name);
  if (sha256(JSON.stringify(p.files)) !== chosen.files)
    throw new Error(`Preview ${p.name} changed after it was approved: approve it again`);
  git("fetch", PUBLISH);
  git("fetch", MIRROR);
  const main = git("rev-parse", "main");
  if (main !== p.commit)
    throw new Error(`main is ${main.slice(0, 12)}, the approved preview ${p.commit.slice(0, 12)}: preview and approve main again`);
  const ff = spawnSync("git", ["merge-base", "--is-ancestor", `${PUBLISH}/main`, p.commit], { cwd: REPO });
  if (ff.status !== 0) throw new Error(`${PUBLISH}/main is not an ancestor of ${p.commit.slice(0, 12)}: publishing would rewrite history`);
  const tags = git("tag", "--points-at", p.commit).split("\n").filter(Boolean);
  const pushes = [PUBLISH, MIRROR].map((remote) => ["push", remote, `${p.commit}:refs/heads/main`, ...tags.map((t) => `refs/tags/${t}`)]);
  console.log(`Publishing ${p.name} (${p.version ?? "?"}${tags.length ? `, tags ${tags.join(" ")}` : ""}):`);
  for (const args of pushes) console.log(`  git ${args.join(" ")}`);
  if (!yes) {
    console.log("Nothing pushed. Add --yes to publish.");
    return false;
  }
  for (const args of pushes) run("git", args, { cwd: REPO, stdio: "inherit" });
  console.log(`Waiting for GitHub Pages to serve ${p.commit.slice(0, 7)} (CI checks, builds and deploys; about 20 minutes)…`);
  for (let minute = 0; minute < 45; minute++) {
    try {
      const live = JSON.parse((await fetchBytes(`${SITE}build.json?v=${p.commit}`)).toString("utf8"));
      if (sameCommit(p.commit, live.commit ?? "")) return verify(p.name);
    } catch {
      /* not deployed yet */
    }
    await new Promise((ok) => setTimeout(ok, 60_000));
  }
  console.log("The deployment did not appear within 45 minutes: check the Actions run, then npm run stage -- verify " + p.name);
  return false;
}

export function remove(name) {
  const dir = previewDir(name);
  if (!existsSync(join(dir, "preview.json"))) throw new Error(`No preview "${name}"`);
  rmSync(dir, { recursive: true, force: true });
  if (approved()?.name === name) rmSync(APPROVED, { force: true });
  console.log(`Removed ${name}`);
}

// ---------------------------------------------------------------------------------------------------------------

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command = "list", ...rest] = process.argv.slice(2);
  const flag = (f) => rest.includes(f);
  const option = (f) => (rest.includes(f) ? rest[rest.indexOf(f) + 1] : undefined);
  const arg = rest.find((a, i) => !a.startsWith("--") && !(i > 0 && ["--port", "--url"].includes(rest[i - 1])));
  try {
    if (command === "build") build(arg ?? "main", { force: flag("--force") });
    else if (command === "open")
      await open(arg, { port: option("--port") ? Number(option("--port")) : undefined, browser: !flag("--no-browser") });
    else if (command === "list") list();
    else if (command === "approve") approve(arg ?? "");
    else if (command === "publish") process.exitCode = (await publish({ yes: flag("--yes") })) ? 0 : 1;
    else if (command === "verify")
      process.exitCode = (await verify(arg ?? approved()?.name ?? "", { url: option("--url"), full: flag("--full") })) ? 0 : 1;
    else if (command === "remove") remove(arg ?? "");
    else throw new Error(`Unknown command "${command}". Commands: build, open, list, approve, publish, verify, remove`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
