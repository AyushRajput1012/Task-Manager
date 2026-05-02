"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/providers";

export default function RequireAuth({ children }) {
  const router = useRouter();
  const { loading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!loading && !isAuthenticated) router.replace("/login");
  }, [loading, isAuthenticated, router]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10 text-sm text-foreground/70">
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return children;
}
