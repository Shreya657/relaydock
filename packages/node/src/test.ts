import crypto from "node:crypto";
import { RelayDock, verifySignature } from "./index";

async function runTest() {
  console.log("Testing relaydock-node SDK...\n");

  const apiKey =
    process.env.RELAYDOCK_API_KEY ||
    "rd_live_bac52ff0b717ce1ee1cc8b58d3a5c2fecff6a9a7d0596cee";

  const relaydock = new RelayDock({
    apiKey,
    baseUrl: "http://localhost:3001",
  });

  // 1. Test Event Ingestion + Idempotency Deduplication
  try {
    console.log("1. Testing relaydock.events.send() & Idempotency...");
    const idemKey = `idem_${Date.now()}`;

    const first = await relaydock.events.send({
      eventType: "payment.succeeded",
      payload: {
        orderId: "ord_sdk_9999",
        amount: 2999,
        currency: "INR",
        customerEmail: "sdk-test@example.com",
      },
      idempotencyKey: idemKey,
    });

    const duplicate = await relaydock.events.send({
      eventType: "payment.succeeded",
      payload: {
        orderId: "ord_sdk_9999",
        amount: 2999,
        currency: "INR",
        customerEmail: "sdk-test@example.com",
      },
      idempotencyKey: idemKey,
    });

    console.log("   Event ID:", first.eventId);
    console.log("   Deliveries Scheduled:", first.deliveriesCount);
    console.log(
      "   Idempotency Replay Match:",
      first.eventId === duplicate.eventId ? "✅ PASSED" : "❌ FAILED\n"
    );
  } catch (error: any) {
    console.error("SDK Ingestion Failed:", error.message);
    return;
  }

  // 2. Test Receiver-Side Signature Verification (Single, Rotation, Buffer, Expiry)
  console.log("\n2. Testing receiver-side signature verification...");

  const newSecret = "whsec_new_secret_99999";
  const oldSecret = "whsec_old_secret_12345";
  const timestamp = Math.floor(Date.now() / 1000);
  const payloadString = JSON.stringify({ orderId: "ord_sdk_9999", amount: 2999 });
  const signedPayload = `${timestamp}.${payloadString}`;

  const newHmac = crypto
    .createHmac("sha256", newSecret)
    .update(signedPayload)
    .digest("hex");

  const oldHmac = crypto
    .createHmac("sha256", oldSecret)
    .update(signedPayload)
    .digest("hex");

  // Dual-signature header during rotation grace period
  const dualHeader = `t=${timestamp},v1=${newHmac},v1=${oldHmac}`;

  const validWithNew = verifySignature({
    payload: payloadString,
    signatureHeader: dualHeader,
    secret: newSecret,
  });

  const validWithOld = verifySignature({
    payload: Buffer.from(payloadString, "utf8"), // Also tests Buffer rawBody
    signatureHeader: dualHeader,
    secret: oldSecret,
  });

  const isTamperedRejected = !verifySignature({
    payload: payloadString,
    signatureHeader: `t=${timestamp},v1=tampered_fake_hash_string`,
    secret: newSecret,
  });

  // Expired timestamp (> 5 minutes old)
  const expiredTs = timestamp - 400;
  const expiredHmac = crypto
    .createHmac("sha256", newSecret)
    .update(`${expiredTs}.${payloadString}`)
    .digest("hex");

  const isExpiredRejected = !verifySignature({
    payload: payloadString,
    signatureHeader: `t=${expiredTs},v1=${expiredHmac}`,
    secret: newSecret,
  });

  console.log("   Dual-Sig (New Secret):", validWithNew ? "✅ PASSED" : "❌ FAILED");
  console.log("   Dual-Sig + Buffer (Old Secret):", validWithOld ? "✅ PASSED" : "❌ FAILED");
  console.log("   Tampered Sig Rejected:", isTamperedRejected ? "✅ PASSED" : "❌ FAILED");
  console.log("   Expired Timestamp Rejected:", isExpiredRejected ? "✅ PASSED" : "❌ FAILED");

  console.log("\nAll SDK Tests Completed!");
}

runTest();