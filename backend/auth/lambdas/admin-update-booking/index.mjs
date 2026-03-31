/**
 * wcds-admin-update-booking
 * Triggered by: API Gateway PUT /admin/booking/update
 *
 * Updates a booking's status in the wcds-bookings table.
 * Only accepts valid statuses. Rejects changes to bookings
 * that were cancelled by the customer.
 */
import { DynamoDBClient, GetItemCommand, UpdateItemCommand } from "@aws-sdk/client-dynamodb";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const BOOKINGS_TABLE = process.env.BOOKINGS_TABLE_NAME || "wcds-bookings";

const VALID_STATUSES = ["Pending", "Confirmed", "In Progress", "Completed", "Cancelled", "Cancelled by Customer"];

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const { bookingRef, status } = body;

    if (!bookingRef || !status) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "bookingRef and status are required." }),
      };
    }

    if (!VALID_STATUSES.includes(status)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}` }),
      };
    }

    // ── Check current status before updating ──────────────────
    const existing = await dynamo.send(new GetItemCommand({
      TableName: BOOKINGS_TABLE,
      Key: { bookingRef: { S: bookingRef } },
      ProjectionExpression: "#s",
      ExpressionAttributeNames: { "#s": "status" },
    }));

    const currentStatus = existing.Item?.status?.S;

    if (currentStatus === "Cancelled by Customer") {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: "Cannot change status — booking was cancelled by customer." }),
      };
    }

    // ── Update status ─────────────────────────────────────────
    await dynamo.send(new UpdateItemCommand({
      TableName: BOOKINGS_TABLE,
      Key: { bookingRef: { S: bookingRef } },
      UpdateExpression: "SET #s = :s, updatedAt = :u",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: {
        ":s": { S: status },
        ":u": { S: new Date().toISOString() },
      },
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: "Booking updated.", bookingRef, status }),
    };
  } catch (err) {
    console.error("admin-update-booking error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Internal server error." }),
    };
  }
};
