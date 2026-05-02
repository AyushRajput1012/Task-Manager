/**
 * Frontend-consumable OpenAPI spec.
 *
 * Why this file exists in the frontend repo:
 * - The app can render API docs (Swagger UI) and keep endpoints/schemas in one place.
 * - The previous version used `swagger-jsdoc` and backend route annotations that don't exist here.
 */

const DEFAULT_BACKEND_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://task-manager-backend-production-2217.up.railway.app";

const baseSpec = {
  openapi: "3.0.3",
  info: {
    title: "Team Task Manager API",
    version: "1.0.0",
    description: "Backend REST API for Team Task Manager.",
  },
  servers: [
    {
      url: "/",
      description: "Same-origin (Next.js proxy rewrites /api -> backend)",
    },
    {
      url: DEFAULT_BACKEND_URL,
      description: "Direct backend",
    },
  ],
  tags: [
    { name: "Auth" },
    { name: "Users" },
    { name: "Projects" },
    { name: "Tasks" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      User: {
        type: "object",
        properties: {
          id: { type: "string", example: "6639b7f1a8f2d8a1c1234567" },
          name: { type: "string", example: "Jane Doe" },
          email: { type: "string", example: "jane@example.com" },
          role: { type: "string", enum: ["Admin", "Member"], example: "Member" },
        },
      },
      UserListItem: {
        type: "object",
        properties: {
          _id: { type: "string", example: "6639b7f1a8f2d8a1c1234567" },
          name: { type: "string", example: "Jane Doe" },
          email: { type: "string", example: "jane@example.com" },
          role: { type: "string", enum: ["Admin", "Member"], example: "Member" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      AuthLoginInput: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", example: "jane@example.com" },
          password: { type: "string", example: "supersecret" },
        },
      },
      AuthSignupInput: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: { type: "string", example: "Jane Doe" },
          email: { type: "string", example: "jane@example.com" },
          password: { type: "string", example: "supersecret" },
        },
      },
      AuthResponse: {
        type: "object",
        properties: {
          token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
          user: { $ref: "#/components/schemas/User" },
        },
      },
      Project: {
        type: "object",
        properties: {
          _id: { type: "string", example: "6639b8a6a8f2d8a1c1234567" },
          name: { type: "string", example: "Website Redesign" },
          description: { type: "string", example: "Refresh marketing site." },
          createdBy: { $ref: "#/components/schemas/User" },
          teamMembers: {
            type: "array",
            items: { $ref: "#/components/schemas/User" },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      Task: {
        type: "object",
        properties: {
          _id: { type: "string", example: "6639b9c9a8f2d8a1c1234567" },
          title: { type: "string", example: "Create wireframes" },
          description: { type: "string", example: "Home and pricing pages." },
          status: { type: "string", enum: ["Pending", "In Progress", "Completed"] },
          assignedTo: { $ref: "#/components/schemas/User" },
          projectId: { $ref: "#/components/schemas/Project" },
          deadline: { type: "string", format: "date-time" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      ProjectInput: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", example: "Website Redesign" },
          description: { type: "string", example: "Refresh marketing site." },
          teamMembers: {
            type: "array",
            items: { type: "string", example: "6639b7f1a8f2d8a1c1234567" },
          },
        },
      },
      TaskInput: {
        type: "object",
        required: ["title", "assignedTo", "projectId", "deadline"],
        properties: {
          title: { type: "string", example: "Create wireframes" },
          description: { type: "string", example: "Home and pricing pages." },
          status: { type: "string", enum: ["Pending", "In Progress", "Completed"] },
          assignedTo: { type: "string", example: "6639b7f1a8f2d8a1c1234567" },
          projectId: { type: "string", example: "6639b8a6a8f2d8a1c1234567" },
          deadline: { type: "string", format: "date-time", example: "2026-05-10T12:00:00.000Z" },
        },
      },
      TaskUpdate: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          status: { type: "string", enum: ["Pending", "In Progress", "Completed"] },
          assignedTo: { type: "string" },
          deadline: { type: "string", format: "date-time" },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
        },
      },
      DeleteResponse: {
        type: "object",
        properties: {
          message: { type: "string", example: "Task deleted" },
        },
      },
    },
  },
  paths: {
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuthLoginInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Logged in",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          400: {
            description: "Bad request",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/auth/signup": {
      post: {
        tags: ["Auth"],
        summary: "Signup",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AuthSignupInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Signed up",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          400: {
            description: "Bad request",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/users": {
      get: {
        tags: ["Users"],
        summary: "List users",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Users",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/UserListItem" },
                },
              },
            },
          },
          401: {
            description: "Unauthorized",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/projects": {
      get: {
        tags: ["Projects"],
        summary: "List projects",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Projects",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Project" },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Projects"],
        summary: "Create project",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ProjectInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Created project",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Project" },
              },
            },
          },
        },
      },
    },
    "/api/projects/{projectId}": {
      get: {
        tags: ["Projects"],
        summary: "Get project by id",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "projectId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "Project",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Project" },
              },
            },
          },
          404: {
            description: "Not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/api/tasks": {
      get: {
        tags: ["Tasks"],
        summary: "List tasks",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "projectId",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
          {
            name: "status",
            in: "query",
            required: false,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "Tasks",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Task" },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Tasks"],
        summary: "Create task",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/TaskInput" },
            },
          },
        },
        responses: {
          200: {
            description: "Created task",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
        },
      },
    },
    "/api/tasks/{taskId}": {
      put: {
        tags: ["Tasks"],
        summary: "Update task",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "taskId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/TaskUpdate" },
            },
          },
        },
        responses: {
          200: {
            description: "Updated task",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          404: {
            description: "Not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Tasks"],
        summary: "Delete task",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "taskId",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: {
            description: "Deleted",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/DeleteResponse" },
              },
            },
          },
        },
      },
    },
  },
};

function getOpenApiSpec() {
  const backendUrl = process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_BACKEND_URL;
  return {
    ...baseSpec,
    servers: [
      {
        url: "/",
        description: "Same-origin (Next.js proxy rewrites /api -> backend)",
      },
      {
        url: backendUrl,
        description: "Direct backend",
      },
    ],
  };
}

module.exports = baseSpec;
module.exports.getOpenApiSpec = getOpenApiSpec;
