/**
 * wcds-submit-concern
 * Triggered by: GCP Cloud Function HTTP POST /submit-concern
 *
 * Registered Clients submit a concern about a service booking.
 * Writes the concern to Firestore (status: "open"), then publishes
 * the concern to the "wcds-concerns" Pub/Sub topic so that
 * wcds-process-concern can assign it to a Dispatch Operator.
 *
 * Required body fields: userId, bookingRef, concernText
 */

import { PubSub }   from "@google-cloud/pubsub";
import { Firestore } from "@google-cloud/firestore";
import { randomUUID } from "crypto";

const pubsub    = new PubSub({ projectId: process.env.GCP_PROJECT_ID });
const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID });

const TOPIC      = process.env.PUBSUB_TOPIC      || "wcds-concerns";
const COLLECTION = process.env.CONCERNS_COLLECTION || "concerns";

const corsHeaders = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const submitConcern = async (req, res) => {
  Object.entries(corsHeaders).forEach(([k, v]) => res.set(k, v));

  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { userId, bookingRef, concernText } = req.body || {};

    // ── Validate required fields ──────────────────────────────────────────────
    if (!userId || !bookingRef || !concernText) {
      return res.status(400).json({ error: "userId, bookingRef, and concernText are required." });
    }

    const concernId = randomUUID();
    const now       = new Date().toISOString();

    // ── Write concern to Firestore ────────────────────────────────────────────
    // Status starts as "open" — process-concern will move it to "assigned"
    const doc = {
      concernId,
      userId,
      bookingRef,
      concernText,
      status:           "open",
      assignedOperator: null,
      operatorResponse: null,
      respondedBy:      null,
      respondedAt:      null,
      createdAt:        now,
      updatedAt:        now
    };

    await firestore.collection(COLLECTION).doc(concernId).set(doc);
    console.log(`Concern stored: concernId=${concernId}, userId=${userId}, bookingRef=${bookingRef}`);

    // ── Publish to Pub/Sub ────────────────────────────────────────────────────
    // process-concern subscribes to this topic and assigns an operator
    const message = { concernId, userId, bookingRef, concernText, createdAt: now };
    const messageBuffer = Buffer.from(JSON.stringify(message));

    const messageId = await pubsub.topic(TOPIC).publishMessage({ data: messageBuffer });
    console.log(`Concern published to Pub/Sub: messageId=${messageId}, concernId=${concernId}`);

    return res.status(201).json({ concernId, messageId, ...doc });

  } catch (err) {
    console.error("submit-concern error:", err);
    return res.status(500).json({ error: err.message });
  }
};
