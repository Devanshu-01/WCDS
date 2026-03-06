/**
 * wcds-post-auth
 * Trigger: Cognito Post Authentication
 * Marks Factor 1 as complete in DynamoDB after password is verified.
 */
const { DynamoDBClient, UpdateItemCommand } = require("@aws-sdk/client-dynamodb");
const client = new DynamoDBClient({ region: "us-east-1" });

exports.handler = async (event) => {
  const username = event.userName;
  await client.send(new UpdateItemCommand({
    TableName: process.env.USERS_TABLE_NAME,
    Key: { username: { S: username } },
    UpdateExpression: "SET mfaStatus = :status",
    ExpressionAttributeValues: { ":status": { S: "factor1_complete" } }
  }));
  return event;
};
