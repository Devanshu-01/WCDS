/**
 * wcds-get-concerns
 * Triggered by: GCP Cloud Function HTTP GET /get-concerns
 *
 * Returns concerns from Firestore, sorted newest-first.
 * Accessible by Registered Clients (own concerns) and Dispatch Operators (all concerns).
 * Frontend is responsible for filtering by role — this endpoint supports both via
 * optional query parameters.
 *
 * Optional query parameters:
 *   ?userId=jsmith        → returns only concerns submitted by that user
 *   ?status=open          → filters by status: "open" | "assigned" | "resolved"
 *   ?assignedOperator=bob → returns concerns assigned to that operator
 */

import { Firestore } from "@google-cloud/firestore";

const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID });

const COLLECTION = process.env.CONCERNS_COLLECTION || "concerns";

const corsHeaders = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const getConcerns = async (req, res) => {
  Object.entries(corsHeaders).forEach(([k, v]) => res.set(k, v));

  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed. Use GET." });
  }

  try {
    const { userId, status, assignedOperator } = req.query;

    // ── Build Firestore query ─────────────────────────────────────────────────
    // Each where() clause avoids a composite index by sorting in memory below.
    // Only one filter is applied at a time — multiple simultaneous filters would
    // require a composite index to be created in GCP Console.
    let query = firestore.collection(COLLECTION);

    if (userId)           query = query.where("userId",           "==", userId);
    else if (status)      query = query.where("status",           "==", status);
    else if (assignedOperator) query = query.where("assignedOperator", "==", assignedOperator);

    const snapshot = await query.get();

    const docs = snapshot.docs
      .map(doc => doc.data())
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    console.log(`get-concerns: returned ${docs.length} records`);
    return res.status(200).json(docs);

  } catch (err) {
    console.error("get-concerns error:", err);
    return res.status(500).json({ error: err.message });
  }
};
