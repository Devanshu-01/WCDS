export const handler = async (event) => {
  for (const record of event.Records) {
    try {
      const sqsBody = JSON.parse(record.body);
      const message = JSON.parse(sqsBody.Message);
      const { userId, email } = message;
      console.log(`Registration notification processed — userId: ${userId}, email: ${email}`);
    } catch (err) {
      console.error("Error processing registration notification:", err);
    }
  }
};
