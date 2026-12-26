import { serveMedia } from "@/lib/media/serve";

// The large copy as an attachment, never the original.
export async function GET(request: Request, { params }: RouteContext<"/photos/download/[id]">) {
  return serveMedia(request, (await params).id, "main", true);
}
export { GET as HEAD };
