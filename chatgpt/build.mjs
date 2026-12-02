#!/usr/bin/env node
/**
 * Builds the ChatGPT package: dist/commflow-chatgpt-<version>.zip, uploaded at
 * platform.openai.com/plugins. The ZIP holds plugin.json, mcp.json, assets/
 * from this folder and the repo's skills/ (shared with the Claude plugin), all
 * at its root, as OpenAI's portable format expects.
 *
 * It checks the limits OpenAI documents first (developers.openai.com/plugins:
 * deploy/submission and build/plugins, read 2026-12-02), so a mistake shows
 * here rather than in the portal. Usage:
 *
 *   node chatgpt/build.mjs           a package to submit: needs the demo video URL
 *   node chatgpt/build.mjs --draft   a package to upload while the video isn't ready
 *
 * Plain Node, no npm installs and no other programs: the ZIP is written here.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const draft = process.argv.includes("--draft");
const problems = [];
const fail = (msg) => problems.push(msg);

// The tools the CommFlow MCP server offers (commflow-server apps/api
// services/mcp/tools/*). Test cases may only name these.
const TOOLS = new Set([
  "list_inboxes", "search_conversations", "get_conversation", "draft_reply", "add_internal_note",
  "search_contacts", "get_contact", "create_contact", "add_contact_note",
  "list_projects", "list_tasks", "create_task", "update_task_status", "list_events",
]);

const readJson = (file) => {
  try { return JSON.parse(readFileSync(join(here, file), "utf8")); }
  catch (err) { fail(`${file}: ${err.message}`); return {}; }
};
const maxLen = (label, value, max, required = true) => {
  if (value === undefined || value === "") { if (required) fail(`${label} is missing`); return; }
  if (typeof value !== "string") return fail(`${label} must be text`);
  if (value.length > max) fail(`${label} is ${value.length} characters; the limit is ${max}`);
};
const https = (label, value, max = 1024) => {
  maxLen(label, value, max);
  if (value && !/^https:\/\/[^/\s?#]+/.test(value)) fail(`${label} must be an https URL`);
};

/** Width and height of a PNG, from its IHDR chunk. */
function pngSize(file) {
  const b = readFileSync(file);
  if (b.length < 24 || b.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length };
}

// plugin.json
const plugin = readJson("plugin.json");
if (plugin.$schema !== "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json") fail("plugin.json: $schema must be the Agent Plugins 1.0.0 plugin schema");
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plugin.name || "") || plugin.name.length > 64) fail("name: lowercase letters, numbers and single hyphens, up to 64");
if (!/^\d+\.\d+\.\d+$/.test(plugin.version || "")) fail("version must be semver, such as 1.0.0");
maxLen("description", plugin.description, 4000);
maxLen("author.name", plugin.author?.name, 120);
if ((plugin.keywords || []).length > 25) fail("keywords: 25 at most");

const openai = plugin.extensions?.["com.openai"] || {};
const ui = openai.interface || {};
maxLen("interface.displayName", ui.displayName, 30);
maxLen("interface.shortDescription", ui.shortDescription, 30);
maxLen("interface.longDescription", ui.longDescription, 4000);
maxLen("interface.developerName", ui.developerName, 80);
maxLen("interface.category", ui.category, 80);
for (const key of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) https(`interface.${key}`, ui[key]);
const prompts = ui.defaultPrompt || [];
if (prompts.length > 3) fail("interface.defaultPrompt: 3 at most");
if (new Set(prompts).size !== prompts.length) fail("interface.defaultPrompt: prompts must differ");
prompts.forEach((p, i) => { maxLen(`interface.defaultPrompt[${i}]`, p, 128); if (/@\w/.test(p)) fail(`interface.defaultPrompt[${i}]: no @mentions`); });

for (const key of ["logo", "composerIcon"]) {
  const rel = ui[key];
  if (!rel) { if (key === "logo") fail("interface.logo is missing"); continue; }
  if (!rel.startsWith("./")) { fail(`interface.${key} must be a ./ path`); continue; }
  const file = join(here, rel);
  if (!existsSync(file)) { fail(`interface.${key}: ${rel} not found`); continue; }
  const size = pngSize(file);
  if (!size) fail(`interface.${key}: ${rel} isn't a PNG`);
  else {
    if (size.width !== size.height) fail(`interface.${key}: must be square, is ${size.width}×${size.height}`);
    if (size.width < 48 || size.width > 4096) fail(`interface.${key}: 48 to 4096 px, is ${size.width}`);
    if (size.bytes > 5 * 1024 * 1024) fail(`interface.${key}: 5 MiB at most`);
  }
}

// Review materials: exactly 5 positive and 3 negative test cases, and the demo video.
const review = openai.review || {};
const positive = review.test_cases?.positive || [];
const negative = review.test_cases?.negative || [];
if (positive.length !== 5) fail(`review.test_cases.positive: needs exactly 5, has ${positive.length}`);
if (negative.length !== 3) fail(`review.test_cases.negative: needs exactly 3, has ${negative.length}`);
positive.forEach((c, i) => {
  for (const key of ["description", "prompt", "tools_triggered", "expected_behavior"]) if (!c[key]) fail(`positive[${i}].${key} is missing`);
  for (const tool of String(c.tools_triggered || "").split(",").map((t) => t.trim()).filter(Boolean)) {
    if (!TOOLS.has(tool)) fail(`positive[${i}].tools_triggered: no tool called ${tool}`);
  }
});
negative.forEach((c, i) => { for (const key of ["description", "prompt"]) if (!c[key]) fail(`negative[${i}].${key} is missing`); });
if (typeof review.commerce !== "boolean") fail("review.commerce must be true or false");
if (!review.demo_recording_url) { if (!draft) fail("review.demo_recording_url is empty: add the video's link, or build with --draft"); }
else https("review.demo_recording_url", review.demo_recording_url, 2048);
if (/password|credential/i.test(JSON.stringify(openai))) fail("plugin.json mentions a password or credentials: those go in the portal's review details, never in the package");

// mcp.json: exactly one remote server over https.
const mcp = readJson("mcp.json");
if (mcp.$schema !== "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json") fail("mcp.json: $schema must be the Agent Plugins 1.0.0 MCP schema");
const servers = Object.values(mcp.mcpServers || {});
if (servers.length !== 1) fail(`mcp.json: needs exactly one server, has ${servers.length}`);
for (const s of servers) {
  if (s.type !== "streamable-http") fail("mcp.json: the server's type must be streamable-http");
  https("mcp.json url", s.url, 2048);
  if (s.headers && Object.keys(s.headers).length) fail("mcp.json: no headers in a public submission");
}

// skills/: each folder has a SKILL.md with a name and description.
const skillsDir = join(root, "skills");
for (const name of readdirSync(skillsDir)) {
  if (!statSync(join(skillsDir, name)).isDirectory()) continue;
  const file = join(skillsDir, name, "SKILL.md");
  if (!existsSync(file)) { fail(`skills/${name}: no SKILL.md`); continue; }
  const head = readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---/);
  if (!head || !/^name:\s*\S/m.test(head[1]) || !/^description:\s*\S/m.test(head[1])) fail(`skills/${name}/SKILL.md: needs name and description in its front matter`);
}

if (problems.length) {
  console.error(`Not built. Fix these first:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}

// The package: its files at the ZIP's root, in a stable order.
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else files.push(full);
  }
};
const entries = [];
for (const item of ["plugin.json", "mcp.json"]) entries.push({ name: item, file: join(here, item) });
walk(join(here, "assets"));
walk(skillsDir);
for (const file of files) {
  const inSkills = file.startsWith(skillsDir + sep);
  entries.push({ name: (inSkills ? "skills/" + relative(skillsDir, file) : relative(here, file)).split(sep).join("/"), file });
}

const dist = join(root, "dist");
mkdirSync(dist, { recursive: true });
const zipPath = join(dist, `commflow-chatgpt-${plugin.version}${draft && !review.demo_recording_url ? "-draft" : ""}.zip`);
writeFileSync(zipPath, zip(entries.map((e) => ({ name: e.name, data: readFileSync(e.file) }))));
console.log(`Built ${relative(root, zipPath)} (${entries.length} files):\n  ${entries.map((e) => e.name).join("\n  ")}`);
if (!review.demo_recording_url) console.log("\nThe demo video URL is still empty: OpenAI won't take the submission until it's set.");

/** CRC-32 (the ZIP polynomial), for each entry's header. */
function crc32(buf) {
  let crc = ~0;
  for (const byte of buf) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

/**
 * A ZIP archive of deflated files (APPNOTE 6.3: local headers, central
 * directory, end record; no ZIP64, which a package this small never needs).
 * Every entry gets the same timestamp, so the same sources give the same bytes.
 */
function zip(items) {
  const DOS_TIME = 0;
  const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const UTF8 = 0x0800;
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of items) {
    const nameBuf = Buffer.from(name, "utf8");
    const packed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(UTF8, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(UTF8, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, packed);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + packed.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(items.length, 8);
  end.writeUInt16LE(items.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}
