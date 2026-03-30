/**
 * wcds-sign-in
 * Triggered by: API Gateway POST /auth/login
 *
 * Factor 1 of the MFA flow — validates userId and password via Cognito.
 * On success, updates mfaStatus to "factor1_complete" in DynamoDB
 * so the user can proceed to Factor 2 (security question).
 */
import { CognitoIdentityProviderClient, InitiateAuthCommand } from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient, GetItemCommand, UpdateItemCommand } from "@aws-sdk/client-dynamodb";

const cognito = new CognitoIdentityProviderClient({ region: "us-east-1" });
const dynamo = new DynamoDBClient({ region: "us-east-1" });

const CLIENT_ID = process.env.COGNITO_CLIENT_ID;
const USERS_TABLE = process.env.USERS_TABLE_NAME;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*"
};

export const handler = async (event) => {
  try {
    // Parse body — API Gateway sends it as a JSON string
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const { userId, password } = body;

    if (!userId || !password) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "userId and password are required." }) };
    }

    // Attempt Cognito authentication with USER_PASSWORD_AUTH flow
    const authResponse = await cognito.send(new InitiateAuthCommand({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: CLIENT_ID,
      AuthParameters: { USERNAME: userId, PASSWORD: password }
    }));

    // Extract the original userId casing from Cognito's ID token
    const idToken = authResponse.AuthenticationResult.IdToken;
    const tokenPayload = JSON.parse(
      Buffer.from(idToken.split(".")[1], "base64").toString()
    );
    const actualUserId = tokenPayload["cognito:username"];
    console.log("Cognito auth succeeded. Typed:", userId, "Actual:", actualUserId);

    // Verify user exists in DynamoDB with the correct casing
    const userRecord = await dynamo.send(new GetItemCommand({
      TableName: USERS_TABLE,
      Key: { userId: { S: actualUserId } }
    }));

    if (!userRecord.Item) {
      console.error("User exists in Cognito but not in DynamoDB:", actualUserId);
      return { statusCode: 401, headers, body: JSON.stringify({ error: "Incorrect user ID or password." }) };
    }

    // Mark Factor 1 complete in DynamoDB
    await dynamo.send(new UpdateItemCommand({
      TableName: USERS_TABLE,
      Key: { userId: { S: actualUserId } },
      UpdateExpression: "SET mfaStatus = :s",
      ExpressionAttributeValues: { ":s": { S: "factor1_complete" } }
    }));

    console.log("Factor 1 complete:", actualUserId);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: "Password verified. Proceed to security question.", userId: actualUserId })
    };

  } catch (err) {
    console.error("Sign-in error:", err);
    if (err.name === "NotAuthorizedException" || err.name === "UserNotFoundException") {
      return { statusCode: 401, headers, body: JSON.stringify({ error: "Incorrect user ID or password." }) };
    }
    return { statusCode: 401, headers, body: JSON.stringify({ error: "Incorrect user ID or password." }) };
  }
};