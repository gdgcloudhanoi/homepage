import { serveMedia } from "@/lib/media/serve";

export async function GET(request: Request, { params }: RouteContext<"/media/[id]/thumb">) {
  return serveMedia(request, (await params).id, "thumb");
}
export { GET as HEAD };
