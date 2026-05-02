import { NextResponse } from "next/server";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const swagger = require("../../swagger.js");

export async function GET() {
  const spec = typeof swagger.getOpenApiSpec === "function" ? swagger.getOpenApiSpec() : swagger;
  return NextResponse.json(spec, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
