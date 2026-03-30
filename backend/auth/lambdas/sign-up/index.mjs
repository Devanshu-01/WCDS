/**
 * wcds-sign-up
 * Triggered by: API Gateway POST /auth/register
 *
 * Registers a new user in both Cognito and DynamoDB.
 * Also generates a Caesar cipher clue (shift=3) stored with the user record
 * for use in Factor 3 of the MFA flow.
 */
import { CognitoIdentityProviderClient, SignUpCommand } from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient, PutItemCommand, GetItemCommand } from "@aws-sdk/client-dynamodb";
import { createHash } from "crypto";

const cognito = new CognitoIdentityProviderClient({ region: "us-east-1" });
const dynamo = new DynamoDBClient({ region: "us-east-1" });

const USERS_TABLE = process.env.USERS_TABLE_NAME;
const CLIENT_ID = process.env.COGNITO_CLIENT_ID;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*"
};

export const handler = async (event) => {
  try {
    // Parse body — API Gateway sends it as a JSON string
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const { userId, email, password, userRole, securityQuestion, securityAnswer } = body;

    // Validate all required fields are present
    if (!userId || !email || !password || !userRole || !securityQuestion || !securityAnswer) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "All fields are required." }) };
    }

    // Check if userId is already taken in DynamoDB
    const existing = await dynamo.send(new GetItemCommand({
      TableName: USERS_TABLE,
      Key: { userId: { S: userId } }
    }));
    if (existing.Item) {
      return { statusCode: 409, headers, body: JSON.stringify({ error: "User ID already taken. Please choose another." }) };
    }

    // Register user in Cognito
    await cognito.send(new SignUpCommand({
      ClientId: CLIENT_ID,
      Username: userId,
      Password: password,
      UserAttributes: [
        { Name: "email", Value: email },
        { Name: "name", Value: userId },
        { Name: "custom:userRole", Value: userRole }
      ]
    }));

    // Generate Caesar cipher clue — pick random word, shift each letter forward by 3
    const WORD_POOL = ["Cloud", "Storm", "Frost", "North", "Blaze", "Winter", "Solar", "Delta", "Omega", "Sigma"];
    const caesarWord = WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)];
    const caesarClue = caesarWord.split("").map(c => {
      if (c >= "A" && c <= "Z") return String.fromCharCode(((c.charCodeAt(0) - 65 + 3) % 26) + 65);
      if (c >= "a" && c <= "z") return String.fromCharCode(((c.charCodeAt(0) - 97 + 3) % 26) + 97);
      return c;
    }).join("");

    // Save full user record to DynamoDB
    // securityAnswer stored lowercase for case-insensitive comparison later
    await dynamo.send(new PutItemCommand({
      TableName: USERS_TABLE,
      Item: {
        userId: { S: userId },
        email: { S: email },
        userRole: { S: userRole },
        securityQuestion: { S: securityQuestion },
        securityAnswer: { S: createHash("sha256").update(securityAnswer.toLowerCase()).digest("hex") },
        caesarClue: { S: caesarClue },
        caesarAnswer: { S: createHash("sha256").update(caesarWord.toLowerCase()).digest("hex") },
        mfaStatus: { S: "pending" },
        createdAt: { S: new Date().toISOString() }
      }
    }));

    console.log("Registration success:", userId);
    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({ message: "Registration successful.", userId })
    };

  } catch (err) {
    console.error("Registration error:", err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};