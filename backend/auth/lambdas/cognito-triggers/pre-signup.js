/**
 * wcds-pre-signup
 * Trigger: Cognito Pre Sign-Up
 * Auto-confirms users so Cognito doesn't send its own verification email.
 */
exports.handler = async (event) => {
  event.response.autoConfirmUser = true;
  event.response.autoVerifyEmail = true;
  return event;
};
