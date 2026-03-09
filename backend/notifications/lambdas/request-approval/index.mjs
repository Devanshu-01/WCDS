import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
const sns = new SNSClient({ region: "us-east-1" });
const BOOKING_TOPIC_ARN = process.env.BOOKING_TOPIC_ARN;
export const handler = async (event) => {
  for (const record of event.Records) {
    try {
      const bookingRequest = JSON.parse(record.body);
      const { userId, email, serviceType, bookingDate, bookingId } = bookingRequest;
      console.log(`Processing booking request: ${bookingId} for user: ${userId}`);
      const status = "confirmed";
      await sns.send(new PublishCommand({
        TopicArn: BOOKING_TOPIC_ARN,
        Message: JSON.stringify({ userId, email, serviceType, bookingDate, bookingId, status, processedAt: new Date().toISOString() }),
        Subject: `Booking ${status}: ${bookingId}`
      }));
      console.log(`Booking ${bookingId} ${status} — published to SNS`);
    } catch (err) {
      console.error("Request approval error:", err);
    }
  }
};
