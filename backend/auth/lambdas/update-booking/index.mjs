/**
 * wcds-update-booking
 * Triggered by: API Gateway POST /booking/update
 *
 * Updates a booking in the wcds-bookings DynamoDB table.
 * Supports changing status (e.g. cancel) and rescheduling (date + time).
 *
 * Request body: { bookingRef, status?, date?, time? }
 *   - At least one of status, date, or time must be provided.
 *   - When cancelling, status should be "Cancelled by Customer".
 *   - When rescheduling (date + time change), status is reset to "Pending".
 */
import { DynamoDBClient, UpdateItemCommand } from "@aws-sdk/client-dynamodb";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const BOOKINGS_TABLE = process.env.BOOKINGS_TABLE_NAME || "wcds-bookings";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    let { bookingRef, status, date, time } = body;

    if (!bookingRef) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "bookingRef is required." }),
      };
    }

    if (!status && !date && !time) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "At least one of status, date, or time must be provided." }),
      };
    }

    // If rescheduling (date or time changed), reset status to Pending
    if ((date || time) && !status) {
      status = "Pending";
    }

    // ── Build update expression dynamically ───────────────────
    const names = {};
    const values = {};
    const parts = [];

    if (status) {
      parts.push("#st = :st");
      names["#st"] = "status";
      values[":st"] = { S: status };
    }
    if (date) {
      parts.push("#dt = :dt");
      names["#dt"] = "date";
      values[":dt"] = { S: date };
    }
    if (time) {
      parts.push("#tm = :tm");
      names["#tm"] = "time";
      values[":tm"] = { S: time };
    }

    // Always set updatedAt
    parts.push("#ua = :ua");
    names["#ua"] = "updatedAt";
    values[":ua"] = { S: new Date().toISOString() };

    await dynamo.send(new UpdateItemCommand({
      TableName: BOOKINGS_TABLE,
      Key: {
        bookingRef: { S: bookingRef },
      },
      UpdateExpression: `SET ${parts.join(", ")}`,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: "Booking updated successfully.",
        bookingRef,
        ...(status && { status }),
        ...(date && { date }),
        ...(time && { time }),
      }),
    };
  } catch (err) {
    console.error("update-booking error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Internal server error." }),
    };
  }
};
