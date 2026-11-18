import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  console.log("✅ Local Next.js app received webhook:", {
    signature,
    rawBody,
  });

  return NextResponse.json({ ok: true, receivedBytes: rawBody.length });
}