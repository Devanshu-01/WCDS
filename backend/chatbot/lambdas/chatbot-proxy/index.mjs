/**
 * wcds-chatbot-proxy
 * Triggered by: HTTP POST (frontend ChatWidget)
 *
 * Acts as the bridge between the React frontend and Dialogflow ES.
 * Receives { sessionId, message } from the frontend, calls Dialogflow
 * detectIntent, and returns the bot reply.
 *
 * Dialogflow's fulfillment webhook (wcds-chatbot-webhook) handles
 * the actual intent logic — this function only routes the message.
 *
 * Env vars required:
 *   DIALOGFLOW_PROJECT_ID — GCP project ID where the Dialogflow agent lives
 */

import { SessionsClient } from "@google-cloud/dialogflow";

const PROJECT_ID = process.env.DIALOGFLOW_PROJECT_ID;

const corsHeaders = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const sessionsClient = new SessionsClient();

export const chatbotProxy = async (req, res) => {
  // Set CORS headers on every response — must happen before any return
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

    console.log(`chatbot-proxy: sessionId=${sessionId}, message="${message}"`);

    // Build the Dialogflow session path
    const sessionPath = sessionsClient.projectAgentSessionPath(PROJECT_ID, sessionId);

    // Build the Dialogflow request
    const dialogflowRequest = {
      session: sessionPath,
      queryInput: {
        text: {
          text:         message,
          languageCode: "en"
        }
      }
    };

    // Call Dialogflow detectIntent
    const [dialogflowResponse] = await sessionsClient.detectIntent(dialogflowRequest);
    const result = dialogflowResponse.queryResult;

    const intentName     = result.intent?.displayName || "unknown";
    const fulfillmentText = result.fulfillmentText || "I'm sorry, I could not process your request.";
    const confidence     = result.intentDetectionConfidence || 0;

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
