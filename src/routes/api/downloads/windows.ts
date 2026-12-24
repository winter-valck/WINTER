import { createFileRoute } from "@tanstack/react-router";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

export const Route = createFileRoute("/api/downloads/windows")({
  server: { handlers: {
    GET: async () => {
      const path = join(process.cwd(), "downloads", "Winter-Windows-x64.zip");
      const file = await stat(path).catch(() => null);
      if (!file?.isFile()) return new Response("La descarga aún no está disponible.", { status: 404 });
      const stream = Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>;
      return new Response(stream, { headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="Winter-Windows-x64.zip"',
        "Content-Length": String(file.size),
      } });
    },
  } },
});
