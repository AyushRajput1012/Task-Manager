import { Fraunces, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "swagger-ui-react/swagger-ui.css";

import { AuthProvider } from "./providers";
import NavBar from "@/components/NavBar";

const displayFont = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
});

const bodyFont = Space_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata = {
  title: "Team Task Manager",
  description: "Team Task Manager (Next.js + Tailwind) frontend.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <NavBar />
          <div className="flex-1">{children}</div>
        </AuthProvider>
      </body>
    </html>
  );
}
