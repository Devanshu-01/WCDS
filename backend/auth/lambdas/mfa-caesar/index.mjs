/**
 * wcds-mfa-caesar
 * Triggered by: API Gateway GET + POST /auth/mfa/caesar
 *
 * Factor 3 of the MFA flow — Caesar cipher challenge.
 * GET  → returns the encrypted clue (e.g. "Khoor") and instructions
 * POST → validates the decoded answer, issues session token on success
 */
import { DynamoDBClient, GetItemCommand, UpdateItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { randomBytes, createHash } from "crypto";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const USERS_TABLE = process.env.USERS_TABLE_NAME;
const SESSIONS_TABLE = process.env.SESSIONS_TABLE_NAME || "wcds-sessions";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*"
};

export const handler = async (event) => {
  try {
    const method = event.httpMethod || "GET";

    // ── GET: return the Caesar cipher clue ───────────────────────────────────
    if (method === "GET") {
      const userId = event.queryStringParameters && event.queryStringParameters.userId;
      if (!userId) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: "userId is required." }) };
      }

      const result = await dynamo.send(new GetItemCommand({
        TableName: USERS_TABLE,
        Key: { userId: { S: userId } }
      }));

      if (!result.Item) {
        return { statusCode: 404, headers, body: JSON.stringify({ error: "User not found." }) };
      }
      // Block access if Factor 2 not completed yet
      if (result.Item.mfaStatus.S !== "factor2_complete") {
        return { statusCode: 403, headers, body: JSON.stringify({ error: "Factor 2 must be completed before Factor 3." }) };
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          clue: result.Item.caesarClue.S,
          instruction: "Decode this word using Caesar cipher (shift = 3). Submit the decoded word."
        })
      };
    }

    // ── POST: validate the decoded Caesar cipher answer ──────────────────────
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const { userId, answer } = body;

    if (!userId || !answer) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "userId and answer are required." }) };
    }

    const result = await dynamo.send(new GetItemCommand({
      TableName: USERS_TABLE,
      Key: { userId: { S: userId } }
    }));

    if (!result.Item) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: "User not found." }) };
    }
    if (result.Item.mfaStatus.S !== "factor2_complete") {
      return { statusCode: 403, headers, body: JSON.stringify({ error: "Factor 2 must be completed before Factor 3." }) };
    }

    // Hash the incoming answer the same way it was stored at registration
    const hashedAnswer = createHash("sha256").update(answer.toLowerCase()).digest("hex");
    if (hashedAnswer !== result.Item.caesarAnswer.S) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: "Incorrect. Try decoding the Caesar cipher again." }) };
    }

    // All 3 factors passed — generate 64-char session token
    const sessionToken = randomBytes(32).toString("hex");
    const ttl = Math.floor(Date.now() / 1000) + 86400; // expires 24h

    // Save session to wcds-sessions (TTL auto-deletes after 24h)
    await dynamo.send(new PutItemCommand({
      TableName: SESSIONS_TABLE,
      Item: {
        sessionToken: { S: sessionToken },
        userId: { S: userId },
        userRole: { S: result.Item.userRole.S },
        createdAt: { S: new Date().toISOString() },
        ttl: { N: String(ttl) }
      }
    }));

    // Mark user as fully authenticated
    await dynamo.send(new UpdateItemCommand({
      TableName: USERS_TABLE,
      Key: { userId: { S: userId } },
      UpdateExpression: "SET mfaStatus = :s",
      ExpressionAttributeValues: { ":s": { S: "authenticated" } }
    }));

    console.log("Full 3-factor auth complete:", userId);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: "Authentication complete. All 3 factors verified.",
        sessionToken,
        userId,
        userRole: result.Item.userRole.S
      })
    };

  } catch (err) {
    console.error("MFA caesar error:", err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};