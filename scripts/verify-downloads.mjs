import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const port = 4187;
const server = spawn(process.execPath, [".output/server/index.mjs"], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) }, stdio: "inherit",
});
try {
  const base = `http://127.0.0.1:${port}`;
  let page;
  for (let i = 0; i < 40; i++) {
    try { page = await fetch(base + "/descargas"); break; }
    catch { await delay(250); }
  }
  if (!page?.ok || !(await page.text()).includes("Tu asistente.")) throw new Error("La página no respondió correctamente.");
  const status = await (await fetch(base + "/api/downloads")).json();
  if (!status.windows?.bytes) throw new Error("No se encontró el paquete Windows.");
  const file = await fetch(base + "/api/downloads/windows");
  if (!file.ok || file.headers.get("content-type") !== "application/zip") throw new Error("La descarga no respondió correctamente.");
  const reader = file.body.getReader();
  const first = await reader.read();
  await reader.cancel();
  if (first.value?.[0] !== 0x50 || first.value?.[1] !== 0x4b) throw new Error("El archivo no es un ZIP.");
  console.log(`Página y descarga correctas. ZIP: ${status.windows.bytes} bytes.`);
} finally { server.kill(); }
