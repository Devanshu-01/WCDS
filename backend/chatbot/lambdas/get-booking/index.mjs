/**
 * wcds-get-booking
 * Triggered by: API Gateway GET /booking?ref=BK-001
 *
 * Looks up a single booking from the wcds-bookings DynamoDB table
 * by booking reference code. Called by the GCP chatbot-webhook function
 * to fulfil the BookingLookup intent.
 *
 * Required query param: ref (booking reference e.g. BK-001)
 */

import { DynamoDBClient, GetItemCommand } from "@aws-sdk/client-dynamodb";

const dynamo = new DynamoDBClient({ region: "us-east-1" });

const BOOKINGS_TABLE = process.env.BOOKINGS_TABLE_NAME;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export const handler = async (event) => {
  if (event.requestContext?.http?.method === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  try {
    const ref = event.queryStringParameters?.ref;

    if (!ref) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Query parameter 'ref' is required (e.g. ?ref=BK-001)" })
      };
    }

    console.log(`get-booking: looking up ref=${ref}`);

    const response = await dynamo.send(new GetItemCommand({
      TableName: BOOKINGS_TABLE,
      Key: {
        booking_ref: { S: ref }
      }
    }));

    if (!response.Item) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ error: `Booking '${ref}' not found.` })
      };
    }

    const item = response.Item;
    const booking = {
      bookingRef:   item.booking_ref?.S  ?? null,
      customerName: item.customer_name?.S ?? null,
      serviceName:  item.service_name?.S  ?? null,
      date:         item.date?.S          ?? null,
      status:       item.status?.S        ?? null,
      time:         item.time?.S          ?? null,
      duration:     item.duration?.S      ?? item.duration?.N ?? null
    };

    console.log(`get-booking: found booking=${JSON.stringify(booking)}`);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(booking)
    };

  } catch (err) {
    console.error("get-booking error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message })
    };
  }
};
