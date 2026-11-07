import { RelayDock, verifySignature } from "./index";

async function runTest() {
  console.log("Testing @relaydock/node SDK...\n");


  const apiKey = process.env.RELAYDOCK_API_KEY || "rd_live_bac52ff0b717ce1ee1cc8b58d3a5c2fecff6a9a7d0596cee";

  const relaydock = new RelayDock({
    apiKey,
    baseUrl: "http://localhost:3001", 
  });

  try {
   
    console.log("1. Sending event via relaydock.events.send()...");
    const response = await relaydock.events.send({
      eventType: "payment.succeeded",
      payload: {
        orderId: "ord_sdk_9999",
        amount: 2999,
        currency: "INR",
        customerEmail: "sdk-test@example.com",
      },
      idempotencyKey: `idem_${Date.now()}`,
    });

    console.log("Event Ingested Successfully!");
    console.log("   Event ID:", response.eventId);
    console.log("   Deliveries Scheduled:", response.deliveriesCount, "\n");
  } catch (error: any) {
    console.error("SDK Ingestion Failed:", error.message);
    return;
  }

  
  console.log("2. Testing receiver-side verifySignature()...");

  const testSecret = "whsec_test_secret_12345";
  const timestamp = Math.floor(Date.now() / 1000);
  const payloadObj = { orderId: "ord_sdk_9999", amount: 2999 };
  const payloadString = JSON.stringify(payloadObj);

  const crypto = await import("node:crypto");
  const signaturePayload = `${timestamp}.${payloadString}`;
  const validHmac = crypto
    .createHmac("sha256", testSecret)
    .update(signaturePayload)
    .digest("hex");

  const validHeader = `t=${timestamp},v1=${validHmac}`;

  
  const isValid = verifySignature({
    payload: payloadString,
    signatureHeader: validHeader,
    secret: testSecret,
  });

 
  const isInvalid = verifySignature({
    payload: payloadString,
    signatureHeader: `t=${timestamp},v1=tampered_fake_hash_string`,
    secret: testSecret,
  });

  console.log("   Valid Signature Check:", isValid ? "✅ PASSED" : "❌ FAILED");
  console.log("   Tampered Signature Check:", !isInvalid ? "✅ PASSED (Rejected properly)" : "❌ FAILED");

  console.log("\nAll SDK Tests Completed!");
}

runTest();