/**
 * wcds-mfa-question
 * Triggered by: API Gateway POST /auth/mfa/question
 * Handles Factor 2 — validates security question answer.
 */
const { DynamoDBClient, GetItemCommand, UpdateItemCommand } = require("@aws-sdk/client-dynamodb");
const dynamo = new DynamoDBClient({ region: "us-east-1" });

exports.handler = async (event) => {
  const body = JSON.parse(event.body);
  const { username, answer } = body;

  const result = await dynamo.send(new GetItemCommand({
    TableName: process.env.USERS_TABLE_NAME,
    Key: { username: { S: username } }
  }));

  const user = result.Item;
  if (!user) return { statusCode: 404, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "User not found" }) };
  if (user.mfaStatus?.S !== "factor1_complete") return { statusCode: 403, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Complete Factor 1 first" }) };

  if (user.securityAnswer?.S?.toLowerCase() !== answer?.toLowerCase()) {
    return { statusCode: 401, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Incorrect answer" }) };
  }

  await dynamo.send(new UpdateItemCommand({
    TableName: process.env.USERS_TABLE_NAME,
    Key: { username: { S: username } },
    UpdateExpression: "SET mfaStatus = :status",
    ExpressionAttributeValues: { ":status": { S: "factor2_complete" } }
  }));

  return { statusCode: 200, headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Factor 2 complete" }) };
};
