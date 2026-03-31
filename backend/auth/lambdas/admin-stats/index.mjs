/**
 * wcds-admin-stats
 * Triggered by: API Gateway GET /admin/stats
 *
 * Scans wcds-users and wcds-bookings tables to return
 * aggregate stats and recent records for the admin dashboard.
 */
import { DynamoDBClient, ScanCommand } from "@aws-sdk/client-dynamodb";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const USERS_TABLE = process.env.USERS_TABLE_NAME || "wcds-users";
const BOOKINGS_TABLE = process.env.BOOKINGS_TABLE_NAME || "wcds-bookings";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  try {
    // ── Scan users ────────────────────────────────────────────
    const usersResult = await dynamo.send(new ScanCommand({
      TableName: USERS_TABLE,
      ProjectionExpression: "userId, userRole, email, createdAt",
    }));

    const users = (usersResult.Items || []).map((item) => ({
      userId:    item.userId?.S    ?? "",
      userRole:  item.userRole?.S  ?? "customer",
      email:     item.email?.S     ?? "",
      createdAt: item.createdAt?.S ?? "",
    }));

    const totalUsers     = users.length;
    const totalCustomers = users.filter(u => u.userRole === "customer").length;
    const totalOperators = users.filter(u => u.userRole === "operator").length;

    const recentRegistrations = users
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10);

    // ── Scan bookings ─────────────────────────────────────────
    let recentBookings = [];
    let totalBookings = 0;

    try {
      const bookingsResult = await dynamo.send(new ScanCommand({
        TableName: BOOKINGS_TABLE,
        ProjectionExpression: "bookingRef, userId, serviceName, #dt, #st, createdAt, #tm, #dur, address, instructions",
        ExpressionAttributeNames: { "#st": "status", "#dur": "duration", "#dt": "date", "#tm": "time" },
      }));

      const bookings = (bookingsResult.Items || []).map((item) => ({
        bookingRef:   item.bookingRef?.S   ?? "",
        customerName: item.userId?.S       ?? "",
        serviceName:  item.serviceName?.S  ?? "",
        date:         item.date?.S         ?? "",
        status:       item.status?.S       ?? "Pending",
        createdAt:    item.createdAt?.S    ?? "",
        time:         item.time?.S         || null,
        duration:     item.duration?.N     || null,
        address:      item.address?.S      || null,
        notes:        item.instructions?.S || null,
      }));

      totalBookings = bookings.length;
      recentBookings = bookings
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 10);
    } catch {
      // table may not exist yet — return empty
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        totalUsers,
        totalCustomers,
        totalOperators,
        totalBookings,
        recentRegistrations,
        recentBookings,
      }),
    };
  } catch (err) {
    console.error("admin-stats error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Internal server error." }),
    };
  }
};
