/**
 * wcds-sign-up
 * Triggered by: API Gateway POST /auth/register
 * Registers user in Cognito and saves details to DynamoDB.
 */
const { CognitoIdentityProviderClient, SignUpCommand } = require("@aws-sdk/client-cognito-identity-provider");
const { DynamoDBClient, PutItemCommand } = require("@aws-sdk/client-dynamodb");

const cognito = new CognitoIdentityProviderClient({ region: "us-east-1" });
const dynamo = new DynamoDBClient({ region: "us-east-1" });

exports.handler = async (event) => {
  const body = JSON.parse(event.body);
  const { username, password, email, name, role = "customer" } = body;

  await cognito.send(new SignUpCommand({
    ClientId: process.env.COGNITO_CLIENT_ID,
    Username: username,
    Password: password,
    UserAttributes: [
      { Name: "email", Value: email },
      { Name: "name", Value: name },
      { Name: "custom:userRole", Value: role }
    ]
  }));

  await dynamo.send(new PutItemCommand({
    TableName: process.env.USERS_TABLE_NAME,
    Item: {
      username:  { S: username },
      email:     { S: email },
      name:      { S: name },
      role:      { S: role },
      mfaStatus: { S: "pending" },
      createdAt: { S: new Date().toISOString() }
    }
  }));

  return {
    statusCode: 200,
    headers: { "Access-Control-Allow-Origin": "*" },
    body: JSON.stringify({ message: "Registration successful" })
  };
};
