import { createFileRoute } from "@tanstack/react-router";
import { stat } from "node:fs/promises";
import { join } from "node:path";

export const Route = createFileRoute("/api/downloads")({
  server: { handlers: {
    GET: async () => {
      const file = await stat(join(process.cwd(), "downloads", "Winter-Windows-x64.zip")).catch(() => null);
      return Response.json({ windows: file?.isFile() ? { bytes: file.size } : null });
    },
  } },
});
