const swaggerJSDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const basePath = "/api";
const publicBaseUrl = process.env.PUBLIC_BASE_URL
  ? `${process.env.PUBLIC_BASE_URL.replace(/\/$/, "")}${basePath}`
  : basePath;

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Nodejs Skill CRUD API",
      version: "1.0.0",
      description: "Express 5 + Supabase (supabase-js + pg pool) REST API for Skill CRUD.",
    },
    servers: [{ url: publicBaseUrl, description: "API base path" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        ApiEnvelope: {
          type: "object",
          properties: {
            isSuccess: { type: "boolean" },
            result: {},
            message: { type: "string" },
            statusCode: { type: "integer" },
          },
        },
        Skill: {
          type: "object",
          properties: {
            id: { type: "integer" },
            name: { type: "string" },
            description: { type: "string", nullable: true },
            level: { type: "string", enum: ["beginner", "intermediate", "advanced"] },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
      },
    },
  },
  apis: ["./routes/*.js"],
};

const swaggerSpec = swaggerJSDoc(options);

function mountSwagger(app) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

module.exports = { mountSwagger, swaggerSpec };
