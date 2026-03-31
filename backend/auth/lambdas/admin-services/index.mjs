/**
 * wcds-admin-services
 * Triggered by: API Gateway GET/POST/PUT/DELETE /admin/services
 *
 * CRUD operations on the wcds-services DynamoDB table.
 */
import { DynamoDBClient, ScanCommand, PutItemCommand, UpdateItemCommand, DeleteItemCommand } from "@aws-sdk/client-dynamodb";
import { randomUUID } from "crypto";

const dynamo = new DynamoDBClient({ region: "us-east-1" });
const SERVICES_TABLE = process.env.SERVICES_TABLE_NAME || "wcds-services";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const handler = async (event) => {
  const method = event.httpMethod;

  if (method === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  try {
    // ── GET — list all services ───────────────────────────────
    if (method === "GET") {
      const result = await dynamo.send(new ScanCommand({ TableName: SERVICES_TABLE }));
      const services = (result.Items || []).map((item) => ({
        serviceId:   item.serviceId?.S    ?? "",
        name:        item.name?.S         ?? "",
        description: item.description?.S  ?? "",
        price:       item.price?.N        ?? "0",
        duration:    item.duration?.S     ?? "",
        category:    item.category?.S     ?? "",
        available:   item.available?.BOOL ?? true,
        createdAt:   item.createdAt?.S    ?? "",
      }));
      return { statusCode: 200, headers, body: JSON.stringify({ services }) };
    }

    // ── POST — create service ─────────────────────────────────
    if (method === "POST") {
      const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
      const { name, price, description, duration, category, available } = body;

      if (!name || price == null) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: "name and price are required." }) };
      }

      const serviceId = `SVC-${randomUUID().slice(0, 8).toUpperCase()}`;
      const createdAt = new Date().toISOString();

      await dynamo.send(new PutItemCommand({
        TableName: SERVICES_TABLE,
        Item: {
          serviceId:   { S: serviceId },
          name:        { S: name },
          description: { S: description || "" },
          price:       { N: String(price) },
          duration:    { S: duration || "" },
          category:    { S: category || "" },
          available:   { BOOL: available !== false },
          createdAt:   { S: createdAt },
        },
      }));

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ message: "Service created.", serviceId }),
      };
    }

    // ── PUT — update service ──────────────────────────────────
    if (method === "PUT") {
      const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
      const { serviceId, name, description, price, duration, category, available } = body;

      if (!serviceId) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: "serviceId is required." }) };
      }

      await dynamo.send(new UpdateItemCommand({
        TableName: SERVICES_TABLE,
        Key: { serviceId: { S: serviceId } },
        UpdateExpression: "SET #n = :n, description = :d, price = :p, #dur = :dur, category = :c, available = :a, updatedAt = :u",
        ExpressionAttributeNames: { "#n": "name", "#dur": "duration" },
        ExpressionAttributeValues: {
          ":n":   { S: name || "" },
          ":d":   { S: description || "" },
          ":p":   { N: String(price ?? 0) },
          ":dur": { S: duration || "" },
          ":c":   { S: category || "" },
          ":a":   { BOOL: available !== false },
          ":u":   { S: new Date().toISOString() },
        },
      }));

      return { statusCode: 200, headers, body: JSON.stringify({ message: "Service updated.", serviceId }) };
    }

    // ── DELETE — remove service ───────────────────────────────
    if (method === "DELETE") {
      const body = event.body ? (typeof event.body === "string" ? JSON.parse(event.body) : event.body) : {};
      const serviceId = body.serviceId || event.queryStringParameters?.serviceId;

      if (!serviceId) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: "serviceId is required." }) };
      }

      await dynamo.send(new DeleteItemCommand({
        TableName: SERVICES_TABLE,
        Key: { serviceId: { S: serviceId } },
      }));

      return { statusCode: 200, headers, body: JSON.stringify({ message: "Service deleted.", serviceId }) };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed." }) };
  } catch (err) {
    console.error("admin-services error:", err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: "Internal server error." }) };
  }
};
