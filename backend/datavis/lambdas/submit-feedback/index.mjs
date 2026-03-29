/**
 * wcds-submit-feedback
 * Triggered by: GCP Cloud Function HTTP POST /submit-feedback
 *
 * Accepts feedback from any user type (Guest, Client, Dispatch Operator).
 * Calls GCP Natural Language API to analyze sentiment of feedbackText,
 * then stores the full feedback record + sentiment results in Firestore
 * under the "feedback" collection.
 *
 * Required body fields: userId, bookingRef, feedbackText, rating, serviceName
 */

import { LanguageServiceClient } from "@google-cloud/language";
import { Firestore } from "@google-cloud/firestore";
import { randomUUID } from "crypto";

const language = new LanguageServiceClient();
const firestore = new Firestore({ projectId: process.env.GCP_PROJECT_ID });

const COLLECTION = process.env.FIRESTORE_COLLECTION || "feedback";

// CORS headers — applied to every response
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

/**
 * Derives a human-readable label from a GCP NL sentiment score.
 * Thresholds: >= 0.25 → POSITIVE, <= -0.25 → NEGATIVE, else NEUTRAL
 * @param {number} score - sentiment score in range [-1.0, 1.0]
 * @returns {"POSITIVE"|"NEGATIVE"|"NEUTRAL"}
 */
function deriveLabel(score) {
  if (score >= 0.25) return "POSITIVE";
  if (score <= -0.25) return "NEGATIVE";
  return "NEUTRAL";
}

export const submitFeedback = async (req, res) => {
  // Set CORS headers on every response
  Object.entries(corsHeaders).forEach(([k, v]) => res.set(k, v));

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return res.status(204).send("");
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { userId, bookingRef, feedbackText, rating, serviceName } = req.body || {};

    // ── Validate required fields ──────────────────────────────────────────────
    if (!userId || !bookingRef || !feedbackText || !serviceName) {
      return res.status(400).json({ error: "userId, bookingRef, feedbackText, and serviceName are required." });
    }
    if (rating === undefined || rating === null) {
      return res.status(400).json({ error: "rating is required." });
    }
    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: "rating must be an integer between 1 and 5." });
    }

    // ── Call GCP Natural Language API ─────────────────────────────────────────
    const [nlResponse] = await language.analyzeSentiment({
      document: {
        content: feedbackText,
        type: "PLAIN_TEXT"
      }
    });

    const { score, magnitude } = nlResponse.documentSentiment;
    const sentimentLabel = deriveLabel(score);

    console.log(`Sentiment for userId=${userId}: score=${score}, magnitude=${magnitude}, label=${sentimentLabel}`);

    // ── Build and store Firestore document ────────────────────────────────────
    const feedbackId = randomUUID();
    const createdAt = new Date().toISOString();

    const doc = {
      feedbackId,
      userId,
      bookingRef,
      feedbackText,
      rating: ratingNum,
      serviceName,
      sentimentScore: score,
      sentimentMagnitude: magnitude,
      sentimentLabel,
      createdAt
    };

    await firestore.collection(COLLECTION).doc(feedbackId).set(doc);

    console.log(`Feedback stored: feedbackId=${feedbackId}, userId=${userId}`);
    return res.status(201).json(doc);

  } catch (err) {
    console.error("submit-feedback error:", err);
    return res.status(500).json({ error: err.message });
  }
};
