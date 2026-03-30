/**
 * wcds-mfa-question
 * Triggered by: API Gateway GET + POST /auth/mfa/question
 *
 * Factor 2 of the MFA flow — security question validation.
 * GET  → returns the security question text for the frontend to display
 * POST → validates the user's answer, updates mfaStatus to factor2_complete
 */
import { DynamoDBClient, GetItemCommand, UpdateItemCommand } from "@aws-sdk/client-dynamodb";
import { createHash } from "crypto";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const USERS_TABLE = process.env.USERS_TABLE_NAME;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*"
};

export const handler = async (event) => {
  try {
    const method = event.httpMethod || "GET";

    // ── GET: return the security question for this user ──────────────────────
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
      // Block access if Factor 1 not completed yet
      if (result.Item.mfaStatus.S !== "factor1_complete") {
        return { statusCode: 403, headers, body: JSON.stringify({ error: "Factor 1 (password) must be completed before Factor 2." }) };
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ securityQuestion: result.Item.securityQuestion.S })
      };
    }

    // ── POST: validate the security question answer ──────────────────────────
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
    if (result.Item.mfaStatus.S !== "factor1_complete") {
      return { statusCode: 403, headers, body: JSON.stringify({ error: "Factor 1 (password) must be completed before Factor 2." }) };
    }

    // Hash the incoming answer the same way it was stored at registration
    const hashedAnswer = createHash("sha256").update(answer.toLowerCase()).digest("hex");
    if (hashedAnswer !== result.Item.securityAnswer.S) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: "Incorrect answer. Please try again." }) };
    }

    // Answer correct — advance MFA to Factor 2 complete
    await dynamo.send(new UpdateItemCommand({
      TableName: USERS_TABLE,
      Key: { userId: { S: userId } },
      UpdateExpression: "SET mfaStatus = :s",
      ExpressionAttributeValues: { ":s": { S: "factor2_complete" } }
    }));

    console.log("Factor 2 complete:", userId);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: "Factor 2 verified. Proceed to Caesar cipher challenge." })
    };

  } catch (err) {
    console.error("MFA question error:", err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};