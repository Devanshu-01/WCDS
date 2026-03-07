export const handler = async (event) => {
  for (const record of event.Records) {
    try {
      const sqsBody = JSON.parse(record.body);
      const message = JSON.parse(sqsBody.Message);
      const { userId, email, loginTime } = message;
      console.log(`Login notification processed — userId: ${userId}, email: ${email}, time: ${loginTime}`);
    } catch (err) {
      console.error("Error processing login notification:", err);
    }
  }
};
