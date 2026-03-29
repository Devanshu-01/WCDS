/**
 * wcds-chatbot-webhook
 * Triggered by: Dialogflow ES fulfillment webhook (HTTP POST)
 *
 * Handles fulfillment for all three chatbot intents:
 *   - NavigationHelp   → returns scripted navigation guidance
 *   - BookingLookup    → queries wcds-get-booking AWS Lambda via API Gateway
 *   - SubmitConcern    → forwards concern to existing wcds-submit-concern GCP function
 *   - Default Fallback → returns a friendly fallback message
 *
 * Env vars required:
 *   GET_BOOKING_URL    — AWS API Gateway URL for wcds-get-booking
 *   SUBMIT_CONCERN_URL — GCP Cloud Function URL for wcds-submit-concern
 */

const GET_BOOKING_URL    = process.env.GET_BOOKING_URL;
const SUBMIT_CONCERN_URL = process.env.SUBMIT_CONCERN_URL;

const corsHeaders = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

// ── Navigation help responses by topic ───────────────────────────────────────
const NAV_RESPONSES = {
  login: `To log in to WCDS:
1. Go to the Login page
2. Enter your User ID and password
3. Answer your security question (MFA Factor 2)
4. Decode the Caesar cipher challenge (MFA Factor 3)
You will then be redirected to your dashboard.`,

  booking: `To book a service:
1. Navigate to the Bookings page from the top menu
2. Select the service type (snow removal, de-icing, etc.)
3. Choose your preferred date and time
4. Confirm your booking — you will receive a booking reference code (e.g. BK-001)
Keep this reference code — you will need it to track or report issues with your booking.`,

  feedback: `To submit feedback:
1. Go to the Feedback page from the top menu
2. Enter your User ID and booking reference number
3. Select the service and give a star rating (1–5)
4. Write your feedback in the text box
5. Click Submit — your feedback is analysed for sentiment automatically.`,

  concerns: `To report a concern:
1. You can report a concern directly in this chat — just say "I have a concern"
2. Or go to the Concerns page from the top menu
3. Provide your User ID, booking reference, and describe the issue
4. Your concern will be assigned to a Dispatch Operator who will follow up with you.`,

  dashboard: `The Admin Dashboard is available to Dispatch Operators only.
It shows:
- Total users, customers, and operators
- Recent registrations
- Recent booking activity
If you are an operator, access it from the top navigation menu after logging in.`
};

const FALLBACK_NAV = `I can help you with the following topics:
- login — how to sign in with MFA
- booking — how to book a service
- feedback — how to submit a review
- concerns — how to report a problem
- dashboard — admin dashboard access
Which would you like help with?`;

// ── Booking lookup via AWS API Gateway ───────────────────────────────────────
async function lookupBooking(bookingRef) {
  const url = `${GET_BOOKING_URL}?ref=${encodeURIComponent(bookingRef)}`;
  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    if (response.status === 404) {
      return `I could not find a booking with reference ${bookingRef}. Please check the reference and try again.`;
    }
    throw new Error(data.error || "Booking lookup failed");
  }

  const { serviceName, duration, status, date, time } = data;
  const parts = [`Booking ${bookingRef}:`];
  if (serviceName) parts.push(`Service: ${serviceName}`);
  if (date)        parts.push(`Date: ${date}`);
  if (time)        parts.push(`Time: ${time}`);
  if (duration)    parts.push(`Duration: ${duration}`);
  if (status)      parts.push(`Status: ${status}`);

  return parts.join("\n");
}

// ── Submit concern via existing GCP Cloud Function ───────────────────────────
async function forwardConcern(userId, bookingRef, concernText) {
  const response = await fetch(SUBMIT_CONCERN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, bookingRef, concernText })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Failed to submit concern");
  }

  return `Your concern has been submitted successfully.
Concern ID: ${data.concernId}
A Dispatch Operator will be assigned and will follow up with you shortly.
Reference your booking: ${bookingRef}`;
}

// ── Main webhook handler ──────────────────────────────────────────────────────
export const chatbotWebhook = async (req, res) => {
  Object.entries(corsHeaders).forEach(([k, v]) => res.set(k, v));

  if (req.method === "OPTIONS") return res.status(204).send("");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const body        = req.body || {};
    const intentName  = body.queryResult?.intent?.displayName || "";
    const parameters  = body.queryResult?.parameters || {};

    console.log(`chatbot-webhook: intent=${intentName}, params=${JSON.stringify(parameters)}`);

    let fulfillmentText = "";

    // ── NavigationHelp ────────────────────────────────────────────────────────
    if (intentName === "NavigationHelp") {
      const topic = (parameters.helptopic || parameters.helpTopic || "").toLowerCase().trim();
      fulfillmentText = NAV_RESPONSES[topic] || FALLBACK_NAV;
    }

    // ── BookingLookup ─────────────────────────────────────────────────────────
    else if (intentName === "BookingLookup") {
      const bookingRef = (parameters.bookingReference || "").trim();
      if (!bookingRef) {
        fulfillmentText = "Please provide your booking reference number (e.g. BK-001).";
      } else {
        fulfillmentText = await lookupBooking(bookingRef);
      }
    }

    // ── SubmitConcern ─────────────────────────────────────────────────────────
    else if (intentName === "SubmitConcern") {
      const userId      = (parameters.userId || "").trim();
      const bookingRef  = (parameters.bookingReference || "").trim();
      const concernText = (parameters.concernText || "").trim();

      if (!userId || !bookingRef || !concernText) {
        fulfillmentText = "I need your user ID, booking reference, and concern details to submit a report.";
      } else {
        fulfillmentText = await forwardConcern(userId, bookingRef, concernText);
      }
    }

    // ── Default Fallback ──────────────────────────────────────────────────────
    else {
      fulfillmentText = `I'm sorry, I didn't understand that. I can help you with:
- App navigation (login, booking, feedback, concerns, dashboard)
- Looking up a booking by reference number
- Submitting a service concern
How can I help you?`;
    }

    console.log(`chatbot-webhook: response="${fulfillmentText.substring(0, 80)}..."`);

    return res.status(200).json({ fulfillmentText });

  } catch (err) {
    console.error("chatbot-webhook error:", err);
    return res.status(200).json({
      fulfillmentText: "Sorry, I encountered an error processing your request. Please try again."
    });
  }
};
