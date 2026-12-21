import path from "path";
import fs from "fs-extra";
import { execFileSync } from "child_process";
import { scaffold } from "../src/scaffold";
import { buildContext } from "../src/utils";
import type { UserChoices } from "../src/types";

// Scaffolds every option combination into .smoke/ and checks the result builds.
// Output lives inside the repo so the generated projects resolve our node_modules.
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, ".smoke");
const tsc = path.join(root, "node_modules", "typescript", "bin", "tsc");

async function main() {
  fs.removeSync(outDir);

  const failures: string[] = [];

  for (const language of ["typescript", "javascript"] as const) {
    for (const commandStyle of ["slash", "prefix", "both"] as const) {
      for (const useSrcFolder of [true, false]) {
        for (const database of ["none", "mongodb"] as const) {
          const name = [language.slice(0, 2), commandStyle, useSrcFolder ? "src" : "flat", database].join("-");
          const choices: UserChoices = {
            projectName: name,
            packageManager: "npm",
            language,
            commandStyle,
            useSrcFolder,
            database,
          };
          const dir = path.join(outDir, name);

          try {
            await scaffold(dir, buildContext(choices));
            check(dir, choices);
            console.log(`  ok    ${name}`);
          } catch (err) {
            console.log(`  FAIL  ${name}`);
            failures.push(`${name}\n${err instanceof Error ? err.message : err}`);
          }
        }
      }
    }
  }

  if (failures.length) {
    console.log(`\n${failures.length} failed:\n`);
    for (const f of failures) console.log(f + "\n");
    process.exit(1);
  }

  fs.removeSync(outDir);
}

main();

function check(dir: string, choices: UserChoices) {
  const pkg = fs.readJsonSync(path.join(dir, "package.json"));
  const codeDir = choices.useSrcFolder ? path.join(dir, "src") : dir;

  if (choices.useSrcFolder) {
    for (const file of ["package.json", ".env.example"]) {
      if (fs.existsSync(path.join(codeDir, file))) throw new Error(`${file} written inside src/`);
    }
  }
  if (choices.commandStyle !== "prefix") {
    const deploy = pkg.scripts.deploy?.split(" ").pop();
    if (!deploy || !fs.existsSync(path.join(dir, deploy))) {
      throw new Error(`deploy script points at a missing file: ${pkg.scripts.deploy}`);
    }
  }

  if (choices.language === "javascript") {
    for (const file of listFiles(codeDir, ".js")) {
      execFileSync(process.execPath, ["--check", file]);
    }
    boot(dir, pkg.scripts.start.split(" ").pop());
    return;
  }

  try {
    execFileSync(process.execPath, [tsc, "-p", dir], { encoding: "utf-8" });
  } catch (err: any) {
    throw new Error(err.stdout || err.message);
  }
  boot(dir, pkg.scripts.start.split(" ").pop());
}

// Without a token the bot should load every handler and then die at login
// (or at the database check). Anything else means the wiring is broken.
function boot(dir: string, entry: string) {
  if (!fs.existsSync(path.join(dir, entry))) throw new Error(`start points at a missing file: ${entry}`);

  const env = { ...process.env, BOT_TOKEN: "", MONGO_URI: "" };
  let output = "";
  try {
    execFileSync(process.execPath, [entry], { cwd: dir, env, encoding: "utf-8", stdio: "pipe", timeout: 20000 });
  } catch (err: any) {
    output = `${err.stdout ?? ""}${err.stderr ?? ""}`;
  }
  if (!/TokenInvalid|MONGO_URI is not set/.test(output)) {
    throw new Error(`bot did not reach login:\n${output.trim().split("\n").slice(0, 8).join("\n")}`);
  }
}

function listFiles(dir: string, suffix: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.name === "node_modules" || entry.name === "dist") return [];
    if (entry.isDirectory()) return listFiles(full, suffix);
    return entry.name.endsWith(suffix) ? [full] : [];
  });
}
