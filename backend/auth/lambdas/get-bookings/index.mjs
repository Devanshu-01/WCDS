/**
 * wcds-get-bookings
 * Triggered by: API Gateway GET /booking?userId=...
 *
 * Scans the wcds-bookings DynamoDB table filtered by userId
 * and returns bookings sorted by createdAt descending.
 */
import { DynamoDBClient, ScanCommand } from "@aws-sdk/client-dynamodb";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const BOOKINGS_TABLE = process.env.BOOKINGS_TABLE_NAME || "wcds-bookings";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const userId = event.queryStringParameters?.userId;

    if (!userId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "userId query parameter is required." }),
      };
    }

    // ── Scan with filter ──────────────────────────────────────────
    const result = await dynamo.send(new ScanCommand({
      TableName: BOOKINGS_TABLE,
      FilterExpression: "userId = :uid",
      ExpressionAttributeValues: {
        ":uid": { S: userId },
      },
    }));

    // ── Unmarshall items ──────────────────────────────────────────
    const bookings = (result.Items || []).map((item) => ({
      bookingRef:    item.bookingRef?.S    ?? "",
      userId:        item.userId?.S        ?? "",
      serviceName:   item.serviceName?.S   ?? "",
      date:          item.date?.S          ?? "",
      time:          item.time?.S          ?? "",
      duration:      Number(item.duration?.N ?? 1),
      address:       item.address?.S       ?? "",
      instructions:  item.instructions?.S  ?? "",
      estimatedCost: Number(item.estimatedCost?.N ?? 0),
      status:        item.status?.S        ?? "pending",
      createdAt:     item.createdAt?.S     ?? "",
    }));

    // ── Sort by createdAt descending ──────────────────────────────
    bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(bookings),
    };
  } catch (err) {
    console.error("get-bookings error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Internal server error." }),
    };
  }
};
