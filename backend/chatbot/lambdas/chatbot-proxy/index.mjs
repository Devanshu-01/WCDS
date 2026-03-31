/**
 * wcds-chatbot-proxy
 * Triggered by: HTTP POST (frontend ChatWidget)
 *
 * Acts as the bridge between the React frontend and Dialogflow ES.
 * Receives { sessionId, message } from the frontend, calls Dialogflow
 * detectIntent, and returns the bot reply.
 *
 * Before reaching Dialogflow, the proxy intercepts certain intents
 * and resolves them via the public AWS data endpoint:
 *   - Services query  → GET …/chatbot/data?type=services
 *   - Booking lookup  → GET …/chatbot/data?type=booking&ref=BK-…
 *
 * Env vars required:
 *   DIALOGFLOW_PROJECT_ID — GCP project ID where the Dialogflow agent lives
 */

import { SessionsClient } from "@google-cloud/dialogflow";

const PROJECT_ID = process.env.DIALOGFLOW_PROJECT_ID;
const DATA_API   = "https://vetnbfvny0.execute-api.us-east-1.amazonaws.com/prod/chatbot/data";

const sessionsClient = new SessionsClient();

// ── Pattern matchers ─────────────────────────────────────────────────────────

const SERVICE_KEYWORDS = /\b(service|available|pricing|price|rates|how much|what do you offer|cost|offer)\b/i;
const BOOKING_REF_RE   = /\bBK-\d{8}-\d{3}\b/i;
const BOOKING_QUERY_RE = /\b(my booking|booking status|track booking|check booking)\b/i;

// ── CORS headers ─────────────────────────────────────────────────────────────

const corsHeaders = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

// ── Main handler ─────────────────────────────────────────────────────────────

export const chatbotProxy = async (req, res) => {
  res.set(corsHeaders);

  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { sessionId, message } = req.body || {};

    if (!sessionId || !message) {
      return res.status(400).json({ error: "sessionId and message are required." });
    }

    if (!message.trim()) {
      return res.status(400).json({ error: "message cannot be empty." });
    }

    if (!PROJECT_ID) {
      console.error("chatbot-proxy: DIALOGFLOW_PROJECT_ID env var is not set");
      return res.status(500).json({ error: "Chatbot not configured — missing DIALOGFLOW_PROJECT_ID." });
    }

    const msgLower = message.toLowerCase();
    console.log(`chatbot-proxy: sessionId=${sessionId}, message="${message}"`);

    // ── 1. Services intent ──────────────────────────────────────────────
    if (SERVICE_KEYWORDS.test(msgLower)) {
      try {
        const apiRes = await fetch(`${DATA_API}?type=services`);
        if (apiRes.ok) {
          const data = await apiRes.json();
          const services = data.services || data || [];

          if (Array.isArray(services) && services.length > 0) {
            const lines = services.map(s => {
              const name  = s.name || "Unknown";
              const price = s.price || "N/A";
              const dur   = s.duration || "N/A";
              const desc  = s.description || "";
              return `• ${name} — $${price} (${dur})${desc ? `\n  ${desc}` : ""}`;
            });

            const reply = `Here are our available services:\n\n${lines.join("\n")}\n\nTo book, sign in and click 'Book Service'.`;
            console.log("chatbot-proxy: served services lookup via data API");
            return res.status(200).json({ sessionId, reply, intent: "ServicesLookup", confidence: 1 });
          }
        }
        // Empty or non-ok — fall through to Dialogflow
      } catch (svcErr) {
        console.error("chatbot-proxy: services fetch failed, falling through to Dialogflow:", svcErr.message);
      }
    }

    // ── 2. Booking lookup intent ────────────────────────────────────────
    const refMatch = message.match(BOOKING_REF_RE);
    const isBookingQuery = BOOKING_QUERY_RE.test(msgLower);

    if (refMatch || isBookingQuery) {
      const bookingRef = refMatch ? refMatch[0].toUpperCase() : null;

      if (bookingRef) {
        try {
          const apiRes = await fetch(`${DATA_API}?type=booking&ref=${encodeURIComponent(bookingRef)}`);
          if (apiRes.ok) {
            const data = await apiRes.json();
            const b = data.booking || data;

            if (b && b.bookingRef) {
              const reply =
                `Booking ${b.bookingRef}:\n` +
                `• Service: ${b.serviceName || "N/A"}\n` +
                `• Date: ${b.date || "N/A"} at ${b.time || "N/A"}\n` +
                `• Duration: ${b.duration || "N/A"} hrs\n` +
                `• Status: ${b.status || "N/A"}\n` +
                `• Address: ${b.address || "N/A"}`;
              console.log(`chatbot-proxy: served booking lookup for ${bookingRef}`);
              return res.status(200).json({ sessionId, reply, intent: "BookingLookup", confidence: 1 });
            } else {
              const reply = `I couldn't find a booking with reference ${bookingRef}. Please double-check the reference number (format: BK-YYYYMMDD-XXX) and try again.`;
              return res.status(200).json({ sessionId, reply, intent: "BookingLookup", confidence: 1 });
            }
          }
          // Non-ok — fall through to Dialogflow
        } catch (bkErr) {
          console.error("chatbot-proxy: booking fetch failed, falling through to Dialogflow:", bkErr.message);
        }
      } else {
        // User asked about bookings but didn't provide a ref
        const reply = "Please provide your booking reference number (format: BK-YYYYMMDD-XXX) and I will look it up for you.";
        return res.status(200).json({ sessionId, reply, intent: "BookingLookupPrompt", confidence: 1 });
      }
    }

    // ── 3. Dialogflow fallback ──────────────────────────────────────────
    const sessionPath = sessionsClient.projectAgentSessionPath(PROJECT_ID, sessionId);

    const dialogflowRequest = {
      session: sessionPath,
      queryInput: {
        text: {
          text:         message,
          languageCode: "en"
        }
      }
    };

    const [dialogflowResponse] = await sessionsClient.detectIntent(dialogflowRequest);
    const result = dialogflowResponse.queryResult;

    const intentName      = result.intent?.displayName || "unknown";
    const fulfillmentText = result.fulfillmentText || "I'm sorry, I could not process your request.";
    const confidence      = result.intentDetectionConfidence || 0;

    console.log(`chatbot-proxy: intent=${intentName}, confidence=${confidence}`);

    return res.status(200).json({
      sessionId,
      reply:      fulfillmentText,
      intent:     intentName,
      confidence
    });

  } catch (err) {
    console.error("chatbot-proxy error:", err.message || err);
    const detail = err.code === 7
      ? "Dialogflow API permission denied — check GCP service account credentials."
      : err.code === 14
        ? "Dialogflow unavailable — check GCP project ID and agent setup."
        : err.message || "Failed to process message. Please try again.";
    return res.status(500).json({ error: detail });
  }
};
