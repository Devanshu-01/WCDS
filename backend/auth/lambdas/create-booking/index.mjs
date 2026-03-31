/**
 * wcds-create-booking
 * Triggered by: API Gateway POST /booking/create
 *
 * Creates a new booking in the wcds-bookings DynamoDB table
 * and optionally publishes a notification to the SNS booking topic.
 */
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const sns = new SNSClient({ region: "us-east-1" });

const BOOKINGS_TABLE = process.env.BOOKINGS_TABLE_NAME || "wcds-bookings";
const BOOKING_TOPIC_ARN = process.env.BOOKING_TOPIC_ARN || "";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
};

export const handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const { userId, serviceName, date, time, duration, address, instructions, estimatedCost } = body;

    // ── Validate required fields ──────────────────────────────────
    if (!userId || !serviceName || !date || !time || !address) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "userId, serviceName, date, time, and address are required." }),
      };
    }

    // ── Generate booking reference ────────────────────────────────
    const datePart = date.replace(/-/g, "");
    const seq = String(Math.floor(Math.random() * 999) + 1).padStart(3, "0");
    const bookingRef = `BK-${datePart}-${seq}`;

    const createdAt = new Date().toISOString();

    // ── Store in DynamoDB ─────────────────────────────────────────
    await dynamo.send(new PutItemCommand({
      TableName: BOOKINGS_TABLE,
      Item: {
        bookingRef:    { S: bookingRef },
        userId:        { S: userId },
        serviceName:   { S: serviceName },
        date:          { S: date },
        time:          { S: time },
        duration:      { N: String(duration || 1) },
        address:       { S: address },
        instructions:  { S: instructions || "" },
        estimatedCost: { N: String(estimatedCost || 0) },
        status:        { S: "Pending" },
        createdAt:     { S: createdAt },
      },
    }));

    // ── Publish to SNS (if topic is configured) ───────────────────
    if (BOOKING_TOPIC_ARN) {
      await sns.send(new PublishCommand({
        TopicArn: BOOKING_TOPIC_ARN,
        Subject: `New Booking: ${bookingRef}`,
        Message: JSON.stringify({
          bookingRef,
          userId,
          serviceName,
          date,
          time,
          duration,
          address,
          estimatedCost,
          status: "pending",
          createdAt,
        }),
      }));
    }

    // ── Return success ────────────────────────────────────────────
    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        message: "Booking created successfully.",
        bookingRef,
        status: "pending",
      }),
    };
  } catch (err) {
    console.error("create-booking error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Internal server error." }),
    };
  }
};
