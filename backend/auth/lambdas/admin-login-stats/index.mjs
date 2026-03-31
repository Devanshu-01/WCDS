/**
 * wcds-admin-login-stats
 * Triggered by: API Gateway GET /admin/login-stats
 *
 * Scans wcds-login-stats table and returns aggregate login metrics:
 * totalLogins, uniqueLogins, loginsByDate (last 7 days), loginsByRole, recentActivity.
 */
import { DynamoDBClient, ScanCommand } from "@aws-sdk/client-dynamodb";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const TABLE = process.env.LOGIN_STATS_TABLE || "wcds-login-stats";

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
    let items = [];
    try {
      const result = await dynamo.send(new ScanCommand({
        TableName: TABLE,
        ProjectionExpression: "loginId, userId, userRole, #ts, loginDate",
        ExpressionAttributeNames: { "#ts": "timestamp" },
      }));
      items = result.Items || [];
    } catch (err) {
      // Table may not exist yet — return zeros
      console.log("Login stats table scan failed (may not exist):", err.message);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          totalLogins: 0,
          uniqueLogins: 0,
          loginsByDate: [],
          loginsByRole: { customers: 0, operators: 0 },
          recentActivity: [],
        }),
      };
    }

    if (items.length === 0) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          totalLogins: 0,
          uniqueLogins: 0,
          loginsByDate: [],
          loginsByRole: { customers: 0, operators: 0 },
          recentActivity: [],
        }),
      };
    }

    const totalLogins = items.length;

    // Unique users
    const userSet = new Set();
    items.forEach(item => {
      if (item.userId?.S) userSet.add(item.userId.S);
    });
    const uniqueLogins = userSet.size;

    // Logins by role
    let customers = 0;
    let operators = 0;
    items.forEach(item => {
      const role = item.userRole?.S || "customer";
      if (role === "operator") operators++;
      else customers++;
    });

    // Logins by date (last 7 days)
    const today = new Date();
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      last7.push(d.toISOString().slice(0, 10));
    }
    const dateCounts = {};
    last7.forEach(d => { dateCounts[d] = 0; });
    items.forEach(item => {
      const ld = item.loginDate?.S;
      if (ld && dateCounts[ld] !== undefined) {
        dateCounts[ld]++;
      }
    });
    const loginsByDate = last7.map(date => ({ date, count: dateCounts[date] }));

    // Recent activity (last 10 by timestamp desc)
    const sorted = items
      .filter(item => item.timestamp?.S)
      .map(item => ({
        userId: item.userId?.S || "",
        userRole: item.userRole?.S || "customer",
        timestamp: item.timestamp.S,
      }))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 10);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        totalLogins,
        uniqueLogins,
        loginsByDate,
        loginsByRole: { customers, operators },
        recentActivity: sorted,
      }),
    };
  } catch (err) {
    console.error("admin-login-stats error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Internal server error." }),
    };
  }
};
