"use client";

import dynamic from "next/dynamic";
import RequireAuth from "@/components/RequireAuth";

const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false });

export default function ApiDocsPage() {
  return (
    <RequireAuth>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">API Docs</h1>
        <p className="mt-1 text-sm text-foreground/70">
          OpenAPI spec rendered via Swagger UI.
        </p>

        <div className="mt-6 overflow-hidden rounded-md border bg-background">
          <SwaggerUI url="/openapi.json" />
        </div>
      </main>
    </RequireAuth>
  );
}
