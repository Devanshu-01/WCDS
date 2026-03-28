/**
 * wcds-respond-concern
 * Triggered by: GCP Cloud Function HTTP POST /respond-concern
 *
 * Allows a Dispatch Operator to respond to an assigned concern.
 * Updates the Firestore document with the response and marks it "resolved".
 * Frontend is responsible for ensuring only Dispatch Operators can call this.
 *
 * Required body fields: concernId, respondedBy, operatorResponse
 */

import { Firestore } from "@google-cloud/firestore";

const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID });

const COLLECTION = process.env.CONCERNS_COLLECTION || "concerns";

const corsHeaders = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const respondConcern = async (req, res) => {
  Object.entries(corsHeaders).forEach(([k, v]) => res.set(k, v));

  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { concernId, respondedBy, operatorResponse } = req.body || {};

    // ── Validate required fields ──────────────────────────────────────────────
    if (!concernId || !respondedBy || !operatorResponse) {
      return res.status(400).json({ error: "concernId, respondedBy, and operatorResponse are required." });
    }

    // ── Fetch the existing concern ────────────────────────────────────────────
    const ref  = firestore.collection(COLLECTION).doc(concernId);
    const snap = await ref.get();

    if (!snap.exists) {
      return res.status(404).json({ error: `Concern ${concernId} not found.` });
    }

    const concern = snap.data();

    // Only "assigned" concerns can be responded to — prevents duplicate responses
    if (concern.status === "resolved") {
      return res.status(409).json({ error: "This concern has already been resolved." });
    }
    if (concern.status === "open") {
      return res.status(409).json({ error: "Concern must be assigned to an operator before it can be responded to." });
    }

    // ── Update Firestore document ─────────────────────────────────────────────
    const now = new Date().toISOString();
    const updates = {
      operatorResponse,
      respondedBy,
      respondedAt: now,
      status:      "resolved",
      updatedAt:   now
    };

    await ref.update(updates);

    console.log(`respond-concern: concernId=${concernId} resolved by ${respondedBy}`);

    // Return the full updated document
    return res.status(200).json({ ...concern, ...updates });

  } catch (err) {
    console.error("respond-concern error:", err);
    return res.status(500).json({ error: err.message });
  }
};
