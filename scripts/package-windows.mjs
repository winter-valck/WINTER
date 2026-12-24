import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";

if (process.platform !== "win32" || process.arch !== "x64") throw new Error("Ejecuta este empaquetado en Windows x64.");
if (!existsSync(".output/server/index.mjs")) throw new Error("Ejecuta npm run build primero.");
const stage = mkdtempSync(join(tmpdir(), "winter-package-"));
const output = resolve("downloads", "Winter-Windows-x64.zip");
try {
  mkdirSync("downloads", { recursive: true });
  cpSync(".output", join(stage, ".output"), { recursive: true });
  cpSync("packaging/windows", stage, { recursive: true });
  cpSync(process.execPath, join(stage, "node.exe"));
  rmSync(output, { force: true });
  const zip = spawnSync("powershell.exe", ["-NoProfile", "-Command",
    "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory($env:WINTER_STAGE, $env:WINTER_ZIP, [System.IO.Compression.CompressionLevel]::Optimal, $false)"], {
    stdio: "inherit", env: { ...process.env, WINTER_STAGE: stage, WINTER_ZIP: output },
  });
  if (zip.status !== 0) throw new Error("No se pudo crear el ZIP.");
  console.log(output);
} finally {
  const base = resolve(tmpdir()) + sep;
  if (resolve(stage).startsWith(base) && resolve(stage).startsWith(base + "winter-package-")) rmSync(stage, { recursive: true, force: true });
}
