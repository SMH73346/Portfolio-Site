// Publish a snapshot of this (private) repo to the public one (D54).
//
//   npm run publish:public -- "What changed"           prepare, check, commit (no push)
//   npm run publish:public -- --check                  prepare and check only
//   options: --ref <commit> (default main), --public <dir> (default ../portfolio-site-public),
//            --blocklist <file> (default docs/project-memory/private/publish-blocklist.txt)
//
// Only the files of <ref> are copied, never its history: the public repo has a
// history of its own (one commit per publish). Files marked `export-ignore` in
// .gitattributes stay private. Before the public folder is touched, the snapshot
// is exported to a temporary folder and checked; any problem stops the run with
// the public folder unchanged:
//   - this repo has no uncommitted changes to tracked files;
//   - the public folder is a clean clone of the public repo on `main`, up to date
//     with GitHub, and shares no commit with this repo (its history was never
//     pushed there);
//   - no `private/` path or `.env` file in the snapshot;
//   - gitleaks finds nothing;
//   - no term from the blocklist (kept in the ignored private/ folder, so the
//     list itself is never published) appears in any text file.
// It commits in the public folder and prints the push command; pushing stays
// with the owner. Pictures can't be read for names: blur them in the pipeline.
import { execFileSync, spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const PUBLIC_REMOTE = "https://github.com/SMH73346/Portfolio-Site.git"
const repo = path.resolve(import.meta.dirname, "../..")

const args = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = args.indexOf(name)
  if (i === -1) return fallback
  const v = args[i + 1]
  args.splice(i, 2)
  return v
}
const checkOnly = args.includes("--check") && args.splice(args.indexOf("--check"), 1)
const ref = opt("--ref", "main")
const pub = path.resolve(repo, opt("--public", "../portfolio-site-public"))
const blocklistFile = path.resolve(repo, opt("--blocklist", "docs/project-memory/private/publish-blocklist.txt"))
const message = args.join(" ").trim()

const stop = (why) => {
  console.error(`\nSTOPPED: ${why}\nThe public folder was not changed.`)
  process.exit(1)
}
const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", maxBuffer: 1 << 28 }).trim()
const ok = (what) => console.log(`ok    ${what}`)

if (!checkOnly && !message) stop('give a commit message: npm run publish:public -- "What changed" (or --check)')

// 1. This repo: no uncommitted changes, and the ref exists.
if (git(repo, "status", "--porcelain", "--untracked-files=no")) stop("this repo has uncommitted changes: commit them first")
const sha = git(repo, "rev-parse", "--verify", `${ref}^{commit}`)
ok(`snapshot of ${ref} (${sha.slice(0, 7)}), no uncommitted changes`)

// 2. The public folder: a clean, up-to-date clone of the public repo on main,
//    sharing no commit with this repo.
if (!fs.existsSync(path.join(pub, ".git"))) stop(`${pub} is not a git folder`)
if (path.resolve(pub) === repo) stop("the public folder is this repo")
const remote = git(pub, "remote", "get-url", "origin")
if (remote !== PUBLIC_REMOTE) stop(`the public folder's origin is ${remote}, expected ${PUBLIC_REMOTE}`)
if (git(repo, "remote", "get-url", "origin") === PUBLIC_REMOTE) stop("this repo's origin is the PUBLIC repo: pushing from here would publish its whole history. Point it at Portfolio-Site-history first")
if (git(pub, "branch", "--show-current") !== "main") stop("the public folder isn't on main")
if (git(pub, "status", "--porcelain", "--untracked-files=no")) stop("the public folder has uncommitted changes")
git(pub, "fetch", "--quiet", "origin")
const local = git(pub, "rev-parse", "main")
const upstream = git(pub, "rev-parse", "origin/main")
if (local !== upstream) {
  const behind = spawnSync("git", ["merge-base", "--is-ancestor", "main", "origin/main"], { cwd: pub }).status === 0
  stop(behind ? "the public folder is behind GitHub: run `git pull --ff-only` there first" : "the public folder's main differs from GitHub's: sort that out first")
}
const shared = git(pub, "rev-list", "--all").split("\n").filter((c) => c && spawnSync("git", ["cat-file", "-e", `${c}^{commit}`], { cwd: repo }).status === 0)
if (shared.length) stop(`the public repo shares ${shared.length} commit(s) with this repo (e.g. ${shared[0].slice(0, 7)}): private history may have been pushed there`)
ok("public folder: clean, on main, up to date with GitHub, no shared history")

// 3. Export the snapshot to a temporary folder, minus export-ignore files.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "folio-publish-"))
const snap = path.join(tmp, "snap")
fs.mkdirSync(snap)
const index = path.join(tmp, "index")
const env = { ...process.env, GIT_INDEX_FILE: index }
execFileSync("git", ["read-tree", sha], { cwd: repo, env })
execFileSync("git", ["--work-tree", snap, "checkout-index", "-a", "-f"], { cwd: repo, env })
let files = git(repo, "ls-tree", "-r", "-z", "--name-only", sha).split("\0").filter(Boolean)
const attrs = execFileSync("git", ["check-attr", `--source=${sha}`, "-z", "export-ignore", "--stdin"], { cwd: repo, input: files.join("\0"), encoding: "utf8", maxBuffer: 1 << 28 }).split("\0")
const ignored = new Set()
for (let i = 0; i + 2 < attrs.length; i += 3) if (attrs[i + 2] === "set") ignored.add(attrs[i])
for (const f of ignored) fs.rmSync(path.join(snap, f), { force: true })
files = files.filter((f) => !ignored.has(f))
ok(`exported ${files.length} files${ignored.size ? `; kept private (export-ignore): ${[...ignored].join(", ")}` : ""}`)

// 4. Checks on the snapshot.
const badPaths = files.filter((f) => /(^|\/)private\//.test(f) || /(^|\/)\.env($|\.)/.test(f) && !f.endsWith(".env.example"))
if (badPaths.length) stop(`private paths in the snapshot: ${badPaths.join(", ")}`)
ok("no private/ or .env paths")

const gitleaks = process.env.GITLEAKS || findGitleaks()
if (!gitleaks) stop("gitleaks not found (install it, or set GITLEAKS to its path)")
const leaks = spawnSync(gitleaks, ["dir", snap, "--redact", "--no-banner", "--exit-code", "3"], { encoding: "utf8" })
if (leaks.status === 3) stop(`gitleaks found secrets:\n${leaks.stdout}${leaks.stderr}`)
if (leaks.status !== 0) stop(`gitleaks failed (${leaks.status}): ${leaks.stderr}`)
ok("gitleaks: no leaks")

if (!fs.existsSync(blocklistFile)) stop(`no blocklist at ${blocklistFile} (it must exist, even if short)`)
const terms = fs.readFileSync(blocklistFile, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
  .map((l) => (l.startsWith("re:") ? new RegExp(l.slice(3), "i") : new RegExp(l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")))
const hits = []
for (const f of files) {
  const buf = fs.readFileSync(path.join(snap, f))
  if (buf.subarray(0, 8000).includes(0)) continue // binary
  const lines = buf.toString("utf8").split("\n")
  lines.forEach((line, n) => terms.forEach((re) => re.test(line) && hits.push(`${f}:${n + 1} (blocklist line: ${re.source.slice(0, 40)})`)))
}
if (hits.length) stop(`blocklisted terms found:\n  ${hits.slice(0, 30).join("\n  ")}${hits.length > 30 ? `\n  … ${hits.length - 30} more` : ""}`)
ok(`blocklist: none of ${terms.length} terms in ${files.length} files`)

if (checkOnly) {
  fs.rmSync(tmp, { recursive: true, force: true })
  console.log("\nCheck only: nothing changed. Run again with a commit message to publish.")
  process.exit(0)
}

// 5. Replace the public folder's tracked files with the snapshot, and commit.
for (const f of git(pub, "ls-files", "-z").split("\0").filter(Boolean)) fs.rmSync(path.join(pub, f), { force: true })
for (const f of files) {
  const to = path.join(pub, f)
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.copyFileSync(path.join(snap, f), to)
}
fs.rmSync(tmp, { recursive: true, force: true })
git(pub, "add", "-A")
if (!git(pub, "status", "--porcelain")) {
  console.log("\nNothing to publish: the public repo already matches.")
  process.exit(0)
}
const stat = git(pub, "diff", "--cached", "--stat")
git(pub, "commit", "-q", "-m", message)
console.log(`\nCommitted in ${pub}:\n${stat}\n\nReview it, then push:\n  cd ${pub}\n  git push`)

function findGitleaks() {
  const which = spawnSync(process.platform === "win32" ? "where" : "which", ["gitleaks"], { encoding: "utf8" })
  if (which.status === 0) return which.stdout.split(/\r?\n/)[0].trim()
  const base = path.join(process.env.LOCALAPPDATA ?? "", "Microsoft/WinGet/Packages")
  if (!fs.existsSync(base)) return null
  const pkg = fs.readdirSync(base).find((d) => d.startsWith("Gitleaks.Gitleaks"))
  return pkg && fs.existsSync(path.join(base, pkg, "gitleaks.exe")) ? path.join(base, pkg, "gitleaks.exe") : null
}
