/**
 * wcds-mfa-caesar
 * Triggered by: API Gateway POST /auth/mfa/caesar
 * Handles Factor 3 — Caesar cipher challenge.
 */
const { DynamoDBClient, GetItemCommand, UpdateItemCommand } = require("@aws-sdk/client-dynamodb");
const dynamo = new DynamoDBClient({ region: "us-east-1" });

function caesarDecode(text, shift) {
  return text.split("").map((char) => {
    if (char.match(/[a-z]/)) return String.fromCharCode(((char.charCodeAt(0) - 97 - shift + 26) % 26) + 97);
    if (char.match(/[A-Z]/)) return String.fromCharCode(((char.charCodeAt(0) - 65 - shift + 26) % 26) + 65);
    return char;
  }).join("");
}

exports.handler = async (event) => {
  const body = JSON.parse(event.body);
  const { username, answer } = body;

  const result = await dynamo.send(new GetItemCommand({
    TableName: process.env.USERS_TABLE_NAME,
    Key: { username: { S: username } }
  }));

  const user = result.Item;
  if (!user) return { statusCode: 404, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "User not found" }) };
  if (user.mfaStatus?.S !== "factor2_complete") return { statusCode: 403, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Complete Factor 2 first" }) };

  const clue = user.caesarClue?.S || username;
  if (caesarDecode(clue, 3).toLowerCase() !== answer?.toLowerCase()) {
    return { statusCode: 401, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Incorrect Caesar cipher answer" }) };
  }

  await dynamo.send(new UpdateItemCommand({
    TableName: process.env.USERS_TABLE_NAME,
    Key: { username: { S: username } },
    UpdateExpression: "SET mfaStatus = :status",
    ExpressionAttributeValues: { ":status": { S: "authenticated" } }
  }));

  return { statusCode: 200, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Authentication complete. All 3 factors passed." }) };
};
