import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const projectRoot = process.cwd();
const lockDirectory = path.join(projectRoot, "node_modules", ".vite", "lock");

function isRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;

  try {
    const status = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
    const state = status.slice(status.lastIndexOf(")") + 2).trim()[0];
    if (state === "Z") return false;
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ESRCH") return false;
  }

  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

if (fs.existsSync(lockDirectory)) {
  for (const filename of fs.readdirSync(lockDirectory)) {
    if (!filename.endsWith(".json")) continue;

    const lockPath = path.join(lockDirectory, filename);
    try {
      const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
      if (!isRunning(lock.pid)) {
        fs.unlinkSync(lockPath);
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        fs.unlinkSync(lockPath);
      }
    }
  }
}

const viteBin = path.join(projectRoot, "node_modules", "vite", "bin", "vite.js");
const vite = spawn(process.execPath, [viteBin, ...process.argv.slice(2)], {
  cwd: projectRoot,
  stdio: "inherit",
  env: process.env,
});

vite.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
