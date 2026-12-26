import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import type { Express } from "express";
import { getBackendUrl } from "./envConfig.js";

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Token Management API",
      version: "1.0.0",
      description:
        "Backend API documentation for ClinicFlow Token Management System",
    },
    servers: [
      {
        url: getBackendUrl(),
        description: "Local server",
      },
    ],
  },
  apis: ["./src/routes/*.ts", "./src/app.ts"],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

/**
 * Mounts Swagger UI at /api-docs on the given Express application.
 */
export function setupSwagger(app: Express): void {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

export default swaggerSpec;
