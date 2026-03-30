/**
 * wcds-mfa-caesar
 * Triggered by: API Gateway GET + POST /auth/mfa/caesar
 *
 * Factor 3 of the MFA flow — Caesar cipher challenge.
 * GET  → generates a random 5-letter word, shifts it by 3, stores the
 *        hashed answer in DynamoDB, and returns the shifted clue.
 * POST → validates the decoded answer, issues session token on success.
 */
import { DynamoDBClient, GetItemCommand, UpdateItemCommand, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { randomBytes, createHash } from "crypto";

/** Generate a random 5-letter lowercase word (e.g. "fxmqt"). */
function generateRandomWord() {
  const bytes = randomBytes(5);
  return Array.from(bytes, b => String.fromCharCode((b % 26) + 97)).join("");
}

/** Shift every letter forward by `shift` positions (Caesar cipher). */
function caesarShift(word, shift) {
  return word.split("").map(c => {
    if (c >= "a" && c <= "z") return String.fromCharCode(((c.charCodeAt(0) - 97 + shift) % 26) + 97);
    return c;
  }).join("");
}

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

      // Generate a fresh random word and its shifted clue every time
      const plainWord = generateRandomWord();           // e.g. "fxmqt"
      const clue = caesarShift(plainWord, 3);            // e.g. "iaptw"
      const hashedAnswer = createHash("sha256").update(plainWord).digest("hex");

      // Persist the hashed answer so POST can verify it
      await dynamo.send(new UpdateItemCommand({
        TableName: USERS_TABLE,
        Key: { userId: { S: userId } },
        UpdateExpression: "SET caesarAnswer = :a",
        ExpressionAttributeValues: { ":a": { S: hashedAnswer } }
      }));

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          clue,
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

    // Hash the incoming answer the same way it was stored by the GET handler
    const hashedAnswer = createHash("sha256").update(answer.toLowerCase()).digest("hex");
    if (!result.Item.caesarAnswer || hashedAnswer !== result.Item.caesarAnswer.S) {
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