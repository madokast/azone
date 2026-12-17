import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Vercel/CI 的部署副本可能没有 .git，此时跳过本地 hooks 配置。
if (!existsSync(resolve(rootDir, ".git"))) {
  process.exit(0);
}

try {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], {
    cwd: rootDir,
    stdio: "inherit",
  });
} catch {
  process.exit(0);
}
