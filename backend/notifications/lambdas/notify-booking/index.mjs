export const handler = async (event) => {
  for (const record of event.Records) {
    try {
      const sqsBody = JSON.parse(record.body);
      const message = JSON.parse(sqsBody.Message);
      const { userId, email, serviceType, bookingDate, bookingId, status } = message;
      console.log(`Booking ${status} notification processed — bookingId: ${bookingId}, userId: ${userId}, email: ${email}, service: ${serviceType}, date: ${bookingDate}`);
    } catch (err) {
      console.error("Error processing booking notification:", err);
    }
  }
};
