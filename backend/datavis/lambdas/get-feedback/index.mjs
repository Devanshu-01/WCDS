/**
 * wcds-get-feedback
 * Triggered by: GCP Cloud Function HTTP GET /get-feedback
 *
 * Returns all feedback documents from Firestore, sorted newest-first.
 * Accessible by all user types (Guest, Client, Dispatch Operator).
 *
 * Optional query parameter:
 *   ?serviceName=Residential Snow Removal  → filters to that service only
 */

import { Firestore } from "@google-cloud/firestore";

const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID });

const COLLECTION = process.env.FIRESTORE_COLLECTION || "feedback";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const getFeedback = async (req, res) => {
  Object.entries(corsHeaders).forEach(([k, v]) => res.set(k, v));

  if (req.method === "OPTIONS") {
    return res.status(204).send("");
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed. Use GET." });
  }

  try {
    const { serviceName } = req.query;

    // ── Build Firestore query ─────────────────────────────────────────────────
    let query = firestore.collection(COLLECTION);

    if (serviceName) {
      query = query.where("serviceName", "==", serviceName);
    }

    const snapshot = await query.get();

    // ── Sort by createdAt descending in memory ────────────────────────────────
    // Firestore orderBy requires a composite index when combined with a where
    // clause — sorting here avoids that deployment dependency.
    const docs = snapshot.docs
      .map(doc => doc.data())
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    console.log(`get-feedback: returned ${docs.length} records${serviceName ? ` for serviceName="${serviceName}"` : ""}`);
    return res.status(200).json(docs);

  } catch (err) {
    console.error("get-feedback error:", err);
    return res.status(500).json({ error: err.message });
  }
};
