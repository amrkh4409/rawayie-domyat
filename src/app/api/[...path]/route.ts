import { type NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ?? "https://rawayie-domyat-backend.vercel.app";

async function proxy(request: NextRequest, path: string[]) {
  const backendPath = `/${path.join("/")}`;
  const url = new URL(backendPath, BACKEND_URL);
  url.search = request.nextUrl.search;

  const headers = new Headers();
  for (const [key, value] of request.headers.entries()) {
    const lower = key.toLowerCase();
    if (
      lower !== "host" &&
      lower !== "connection" &&
      lower !== "accept-encoding" &&
      value
    ) {
      headers.set(key, value);
    }
  }
  // Request identity encoding from the origin: Node's fetch auto-decompresses
  // the response body, so forwarding a `content-encoding` header to the
  // browser would make it try to decode already-plain bytes
  // (net::ERR_CONTENT_DECODING_FAILED).
  headers.set("accept-encoding", "identity");

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > 0) {
      init.body = buffer;
    }
  }

  try {
    const response = await fetch(url.toString(), init);

    // Build response headers — forward non-set-cookie headers normally.
    const responseHeaders = new Headers();
    for (const [key, value] of response.headers.entries()) {
      const lower = key.toLowerCase();
      if (
        lower !== "transfer-encoding" &&
        lower !== "content-encoding" &&
        lower !== "content-length" &&
        lower !== "set-cookie" &&
        value
      ) {
        responseHeaders.set(key, value);
      }
    }

    // Set-Cookie must be forwarded individually (Headers.entries() merges them
    // into one comma-joined string, which browsers cannot parse). Also strip
    // Domain (cookies set on localhost, not the backend domain) and strip Secure
    // (proxy runs on HTTP in dev — Secure cookies would be dropped by the
    // browser). Rewrite SameSite=None → SameSite=Lax for the same reason.
    const setCookies = response.headers.getSetCookie?.() ?? [];
    for (const raw of setCookies) {
      const cleaned = raw
        .replace(/;\s*Domain=[^;]*/gi, "")
        .replace(/;\s*Secure/gi, "")
        .replace(/;\s*SameSite=None/gi, "; SameSite=Lax");
      responseHeaders.append("set-cookie", cleaned);
    }

    return new NextResponse(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error(`[API Proxy Error] ${request.method} ${url.toString()}:`, error);
    return NextResponse.json(
      {
        statusCode: 502,
        message: "Failed to connect to backend service",
        error: error instanceof Error ? error.message : "Bad Gateway",
      },
      { status: 502 },
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return proxy(request, path);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return proxy(request, path);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return proxy(request, path);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return proxy(request, path);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return proxy(request, path);
}

