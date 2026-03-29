/**
 * wcds-process-concern
 * Triggered by: GCP Pub/Sub topic "wcds-concerns" (CloudEvent)
 *
 * Fires automatically whenever wcds-submit-concern publishes a new concern.
 * Selects a random Dispatch Operator from the OPERATOR_IDS env var,
 * then updates the Firestore concern document with the assigned operator.
 *
 * OPERATOR_IDS: comma-separated list of Cognito userIds with role "operator"
 *   e.g. OPERATOR_IDS=alice,bob,carol
 *   Obtain these by running: aws cognito-idp list-users --user-pool-id us-east-1_QHfErXhxF
 *   and filtering for custom:userRole = "operator"
 *
 * NOT an HTTP function — no req/res, no CORS headers.
 * Pub/Sub delivers messages as base64-encoded JSON in cloudEvent.data.message.data
 */

import { Firestore } from "@google-cloud/firestore";

const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID });

const COLLECTION = process.env.CONCERNS_COLLECTION || "concerns";

// Comma-separated operator userId list — set this env var at deploy time
const OPERATOR_IDS = (process.env.OPERATOR_IDS || "")
  .split(",")
  .map(id => id.trim())
  .filter(Boolean);

/**
 * Selects a random element from an array.
 * Falls back to "unassigned-operator" if the list is empty so the function
 * never crashes on a misconfigured deployment.
 */
function pickRandom(arr) {
  if (!arr.length) return "unassigned-operator";
  return arr[Math.floor(Math.random() * arr.length)];
}

export const processConcern = async (cloudEvent) => {
  try {
    // ── Decode Pub/Sub message ────────────────────────────────────────────────
    // In gen2, cloudEvent.data may arrive as a pre-parsed object OR as a
    // base64-encoded JSON string depending on the runtime version. Unwrap first.
    let envelope = cloudEvent?.data;
    if (typeof envelope === "string") {
      try {
        // Try base64-encoded JSON first (most common gen2 variation)
        envelope = JSON.parse(Buffer.from(envelope, "base64").toString("utf8"));
      } catch {
        // Fall back to plain JSON string
        envelope = JSON.parse(envelope);
      }
    }

    // Determine which shape the payload arrived in:
    //   Shape A (expected): envelope.message.data is a base64 string
    //   Shape B (actual on this runtime): envelope IS the concern object directly
    let message;
    if (envelope?.concernId) {
      // Shape B — data was already fully decoded by the time it reached the handler
      message = envelope;
    } else if (envelope?.message?.data) {
      // Shape A — standard Pub/Sub CloudEvent wrapping
      message = JSON.parse(Buffer.from(envelope.message.data, "base64").toString("utf8"));
    } else {
      console.error("process-concern: unrecognised envelope shape:", JSON.stringify(envelope));
      return;
    }
    const { concernId, userId, bookingRef } = message;

    if (!concernId) {
      console.error("process-concern: missing concernId in message payload");
      return;
    }

    // ── Pick a random operator ────────────────────────────────────────────────
    const assignedOperator = pickRandom(OPERATOR_IDS);
    const now = new Date().toISOString();

    console.log(`Assigning concernId=${concernId} (userId=${userId}, bookingRef=${bookingRef}) → operator=${assignedOperator}`);

    // ── Update Firestore document ─────────────────────────────────────────────
    // Moves status from "open" → "assigned" and records which operator was chosen
    await firestore.collection(COLLECTION).doc(concernId).update({
      assignedOperator,
      status:    "assigned",
      updatedAt: now
    });

    console.log(`process-concern complete: concernId=${concernId} assigned to ${assignedOperator}`);

  } catch (err) {
    // Log but do not rethrow — rethrowing causes Pub/Sub to redeliver indefinitely
    console.error("process-concern error:", err);
  }
};
