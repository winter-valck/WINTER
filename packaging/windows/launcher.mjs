import { spawn } from "node:child_process";
import { get } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const cwd = dirname(fileURLToPath(import.meta.url));
const url = "http://127.0.0.1:4173/";
const server = spawn(process.execPath, [".output/server/index.mjs"], {
  cwd, stdio: "inherit", env: { ...process.env, HOST: "127.0.0.1", PORT: "4173" },
});
let opened = false;
function check(attempt = 0) {
  if (opened || server.exitCode !== null || attempt > 60) return;
  const request = get(url, (response) => {
    response.resume();
    if (response.statusCode && response.statusCode < 500) {
      opened = true;
      const browser = spawn("explorer.exe", [url], { detached: true, stdio: "ignore" });
      browser.on("error", () => console.log("Abre " + url + " en tu navegador."));
      browser.unref();
    } else setTimeout(() => check(attempt + 1), 500);
  });
  request.on("error", () => setTimeout(() => check(attempt + 1), 500));
  request.setTimeout(1000, () => request.destroy());
}
server.on("error", (error) => { console.error(error.message); process.exitCode = 1; });
server.on("exit", (code) => { process.exitCode = code ?? 0; });
check();
