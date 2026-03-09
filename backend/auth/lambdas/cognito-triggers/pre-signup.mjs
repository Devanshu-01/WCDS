/**
 * wcds-pre-signup
 * Trigger: Cognito Pre Sign-Up
 *
 * Cognito normally sends its own email verification before confirming a user.
 * This trigger auto-confirms users immediately so Cognito stays out of the way.
 * Our own registration Lambda (wcds-sign-up) handles saving data to DynamoDB.
 */
export const handler = async (event) => {
  // Tell Cognito: confirm this user immediately, no email verification needed
  event.response.autoConfirmUser = true;
  event.response.autoVerifyEmail = true;

  // Must return the event object — Cognito requires this from all triggers
  return event;
};