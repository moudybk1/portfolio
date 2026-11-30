import { Source_Serif_4 } from "next/font/google";

// A book face for long reading; headings and UI keep the site's sans.
// The article page and the admin editor both use it, so they look alike.
export const readingFont = Source_Serif_4({
  variable: "--font-reading",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});
