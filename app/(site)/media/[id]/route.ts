import { serveMedia } from "@/lib/media/serve";

export async function GET(request: Request, { params }: RouteContext<"/media/[id]">) {
  return serveMedia(request, (await params).id, "main");
}
// Next would answer HEAD by running GET, and open the file for nothing.
export { GET as HEAD };
