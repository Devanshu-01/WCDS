/**
 * wcds-sign-in
 * Triggered by: API Gateway POST /auth/login
 * Handles Factor 1 — Username/Password via Cognito.
 */
const { CognitoIdentityProviderClient, InitiateAuthCommand } = require("@aws-sdk/client-cognito-identity-provider");
const cognito = new CognitoIdentityProviderClient({ region: "us-east-1" });

exports.handler = async (event) => {
  const body = JSON.parse(event.body);
  const { username, password } = body;

  try {
    const result = await cognito.send(new InitiateAuthCommand({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: process.env.COGNITO_CLIENT_ID,
      AuthParameters: { USERNAME: username, PASSWORD: password }
    }));

    return {
      statusCode: 200,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({
        message: "Factor 1 complete. Proceed to security question.",
        accessToken: result.AuthenticationResult.AccessToken,
        idToken: result.AuthenticationResult.IdToken
      })
    };
  } catch (error) {
    return {
      statusCode: 401,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ message: "Invalid username or password" })
    };
  }
};
