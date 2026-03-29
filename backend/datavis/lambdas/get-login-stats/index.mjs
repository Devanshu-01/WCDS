/**
 * wcds-get-login-stats
 * Triggered by: API Gateway GET /datavis/login-stats
 *
 * Admin dashboard endpoint — intended for Dispatch Operators only.
 * Frontend is responsible for gating access by userRole from the session token.
 *
 * Data sources:
 *   - Cognito User Pool  → total users, role breakdown, recent registrations
 *   - DynamoDB Bookings  → total bookings, recent booking activity
 *
 * Returns:
 *   totalUsers, totalCustomers, totalOperators  — from Cognito
 *   totalBookings                               — from Bookings table
 *   recentRegistrations (last 10)               — from Cognito, newest first
 *   recentBookings (last 10)                    — from Bookings table, newest first
 */

import { CognitoIdentityProviderClient, ListUsersCommand } from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient, ScanCommand } from "@aws-sdk/client-dynamodb";

const cognito = new CognitoIdentityProviderClient({ region: "us-east-1" });
const dynamo  = new DynamoDBClient({ region: "us-east-1" });

const USER_POOL_ID    = process.env.COGNITO_USER_POOL_ID;
const BOOKINGS_TABLE  = process.env.BOOKINGS_TABLE_NAME;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*"
};

/**
 * Pages through all Cognito users and returns them as plain objects.
 * Cognito returns max 60 users per call — loop until PaginationToken is absent.
 */
async function getAllCognitoUsers() {
  const users = [];
  let paginationToken = undefined;

  do {
    const response = await cognito.send(new ListUsersCommand({
      UserPoolId: USER_POOL_ID,
      // Fetch only attributes this function needs — reduces response size
      AttributesToGet: ["email", "custom:userRole"],
      ...(paginationToken && { PaginationToken: paginationToken })
    }));

    for (const user of response.Users || []) {
      // Flatten Cognito's [{Name, Value}] attribute array into a plain object
      const attrs = Object.fromEntries(
        (user.Attributes || []).map(a => [a.Name, a.Value])
      );
      users.push({
        userId:    user.Username,
        email:     attrs["email"]            ?? null,
        userRole:  attrs["custom:userRole"]  ?? null,
        // UserCreateDate is a JS Date object from the SDK
        createdAt: user.UserCreateDate?.toISOString() ?? null
      });
    }

    paginationToken = response.PaginationToken;
  } while (paginationToken);

  return users;
}

/**
 * Scans the entire Bookings table with pagination.
 * "date", "status", and "time" are DynamoDB reserved words — aliased via
 * ExpressionAttributeNames to avoid a ValidationException.
 */
async function getAllBookings() {
  const items = [];
  let lastKey = undefined;

  do {
    const response = await dynamo.send(new ScanCommand({
      TableName: BOOKINGS_TABLE,
      ProjectionExpression: "booking_ref, customer_name, service_name, #dt, #st, #tm, #dur",
      ExpressionAttributeNames: {
        "#dt":  "date",
        "#st":  "status",
        "#tm":  "time",
        "#dur": "duration"
      },
      ExclusiveStartKey: lastKey
    }));

    for (const item of response.Items || []) {
      items.push({
        bookingRef:   item.booking_ref?.S   ?? null,
        customerName: item.customer_name?.S ?? null,
        serviceName:  item.service_name?.S  ?? null,
        date:         item.date?.S          ?? null,
        status:       item.status?.S        ?? null,
        time:         item.time?.S          ?? null,
        duration:     item.duration?.S      ?? item.duration?.N ?? null
      });
    }

    lastKey = response.LastEvaluatedKey;
  } while (lastKey);

  return items;
}

export const handler = async (event) => {
  try {
    // Run both data fetches in parallel — no dependency between them
    const [allUsers, allBookings] = await Promise.all([
      getAllCognitoUsers(),
      getAllBookings()
    ]);

    // ── User role counts ──────────────────────────────────────────────────────
    let customers = 0;
    let operators = 0;

    for (const u of allUsers) {
      if (u.userRole === "customer")       customers++;
      else if (u.userRole === "operator")  operators++;
    }

    // ── Recent registrations — last 10, newest first ──────────────────────────
    const recentRegistrations = allUsers
      .filter(u => u.createdAt)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map(({ userId, email, userRole, createdAt }) => ({ userId, email, userRole, createdAt }));

    // ── Recent bookings — last 10, sorted by date descending ──────────────────
    const recentBookings = allBookings
      .filter(b => b.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);

    const payload = {
      totalUsers:           allUsers.length,
      totalCustomers:       customers,
      totalOperators:       operators,
      totalBookings:        allBookings.length,
      recentRegistrations,
      recentBookings
    };

    console.log(
      `get-login-stats: users=${allUsers.length} (customers=${customers}, operators=${operators}), bookings=${allBookings.length}`
    );
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(payload)
    };

  } catch (err) {
    console.error("get-login-stats error:", err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message })
    };
  }
};
