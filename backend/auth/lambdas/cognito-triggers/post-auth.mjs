/**
 * wcds-post-auth
 * Trigger: Cognito Post Authentication
 *
 * Fires automatically after a user successfully passes Cognito password check.
 * Marks Factor 1 (password) as complete in DynamoDB so the MFA flow can proceed
 * to Factor 2 (security question).
 */
import { DynamoDBClient, UpdateItemCommand } from "@aws-sdk/client-dynamodb";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const USERS_TABLE = process.env.USERS_TABLE_NAME;

export const handler = async (event) => {
  // event.userName is the userId passed by Cognito after successful password auth
  const userId = event.userName;
  console.log("Post-auth trigger fired for:", userId);

  try {
    // Update mfaStatus to factor1_complete so Factor 2 endpoint will allow access
    await dynamo.send(new UpdateItemCommand({
      TableName: USERS_TABLE,
      Key: { userId: { S: userId } },
      UpdateExpression: "SET mfaStatus = :s",
      ExpressionAttributeValues: { ":s": { S: "factor1_complete" } }
    }));
    console.log("mfaStatus set to factor1_complete for:", userId);
  } catch (err) {
    // Log but don't throw — Cognito still needs the event returned
    console.error("Post-auth DynamoDB error:", err);
  }

  // Must return the event object — Cognito requires this from all triggers
  return event;
};