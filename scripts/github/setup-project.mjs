/**
 * Creates the labels, milestones, issues and project board from tasks.json.
 *
 *   node scripts/github/setup-project.mjs           show what would happen
 *   node scripts/github/setup-project.mjs --apply   do it
 *
 * Needs the GitHub CLI signed in as the repository owner:
 *   gh auth login
 *   gh auth refresh -s project
 * Safe to run again: existing labels, milestones, issues and board are reused.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const OWNER = "webteam-ieeesliit";
const REPO = `${OWNER}/ras-battle-arena`;
const PROJECT = "Battle Arena Website";
const APPLY = process.argv.includes("--apply");

const tasks = JSON.parse(readFileSync(new URL("./tasks.json", import.meta.url), "utf8"));
const gh = (...args) => execFileSync("gh", args, { encoding: "utf8" }).trim();
const json = (...args) => JSON.parse(gh(...args) || "null");

const LABELS = {
  "area: registration": "1d76db",
  "area: admin": "5319e7",
  "area: bracket": "b60205",
  "area: public pages": "0e8a16",
  "area: database": "fbca04",
  "needs lead attention": "d93f0b",
  task: "c5def5",
  blocked: "000000",
};
const MILESTONES = {
  "Registration open": "2026-12-16T00:00:00Z",
  "Mini Battle ready": "2027-01-31T00:00:00Z",
};

function body(t) {
  const list = (items) => items.map((i) => `- ${i}`).join("\n");
  return [
    `**Requirements:** ${t.reqs}  **Stream:** ${t.stream}`,
    t.needs.length ? `**Start after:** ${t.needs.join(", ")}` : "**Can start now.**",
    `## Backend\n${list(t.backend)}`,
    `## Frontend\n${list(t.frontend)}`,
    `## Files this task owns\nChange only these, so tasks do not collide.\n${list(t.files.map((f) => `\`${f}\``))}`,
    `## Rules\nMeet IMPLEMENTATION_RULES.md, including the non-functional requirements. For this task:\n${list(t.rules)}`,
    `## Done when\n${t.done.map((d) => `- [ ] ${d}`).join("\n")}`,
    `Branch: \`task/${t.id.toLowerCase()}-...\`  Pull request title: \`[${t.id}] ${t.title}\`. See CONTRIBUTING.md.`,
  ].join("\n\n");
}

if (!APPLY) {
  console.log(`DRY RUN for ${REPO}. Nothing is changed.\n`);
  console.log(`Labels: ${Object.keys(LABELS).join(", ")}`);
  console.log(`Milestones: ${Object.keys(MILESTONES).join(", ")}`);
  console.log(`Project board: "${PROJECT}"\nIssues:`);
  for (const t of tasks) {
    console.log(`  [${t.id}] ${t.title}  (${t.milestone}${t.needs.length ? `, after ${t.needs.join(", ")}` : ""})`);
  }
  console.log("\nRun again with --apply to create them.");
  process.exit(0);
}

for (const [name, color] of Object.entries(LABELS)) {
  gh("label", "create", name, "--color", color, "--repo", REPO, "--force");
}
console.log("Labels ready.");

const existingMilestones = json("api", `repos/${REPO}/milestones?state=all`).map((m) => m.title);
for (const [title, due] of Object.entries(MILESTONES)) {
  if (!existingMilestones.includes(title)) {
    gh("api", `repos/${REPO}/milestones`, "-f", `title=${title}`, "-f", `due_on=${due}`);
  }
}
console.log("Milestones ready.");

let project = json("project", "list", "--owner", OWNER, "--format", "json").projects.find(
  (p) => p.title === PROJECT
);
project ??= json("project", "create", "--owner", OWNER, "--title", PROJECT, "--format", "json");
try {
  gh("project", "link", String(project.number), "--owner", OWNER, "--repo", REPO);
} catch {
  // Already linked.
}
console.log(`Project: ${project.url}`);

const issues = json("issue", "list", "--repo", REPO, "--state", "all", "--limit", "200", "--json", "title,url");
for (const t of tasks) {
  const title = `[${t.id}] ${t.title}`;
  let url = issues.find((i) => i.title.startsWith(`[${t.id}]`))?.url;
  if (!url) {
    const labels = ["task", `area: ${t.area}`, ...(t.needs.length ? ["blocked"] : [])];
    url = gh(
      "issue", "create", "--repo", REPO, "--title", title, "--body", body(t),
      "--milestone", t.milestone, ...labels.flatMap((l) => ["--label", l])
    );
    console.log(`Created ${title}`);
  }
  gh("project", "item-add", String(project.number), "--owner", OWNER, "--url", url);
}
console.log("\nAll tasks are on the board.");
