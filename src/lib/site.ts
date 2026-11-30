export const siteConfig = {
  name: "Moudy",
  title: "Moudy | Customer Support Specialist",
  description:
    "Customer Support Specialist helping teams turn everyday support into loyalty — with empathy, calm triage, and clear operations. Experience forged in Web3, ready for any industry.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://moudy.xyz",
  locale: "en_US",
  email: "moudy.eth@gmail.com",
  twitter: "mowdylowdy",
  ogImage: "/about-photo.png",
  keywords: [
    "Moudy",
    "Customer Support Specialist",
    "Web3 support",
    "community support",
    "customer success",
    "Discord support",
    "Telegram support",
    "ticket triage",
    "support operations",
  ],
  sameAs: [
    "https://x.com/mowdylowdy",
    "https://www.linkedin.com/in/yogabk/",
    "https://t.me/mowdylowdy",
    "https://discord.com/users/490201818123730954",
  ],
} as const;

// Pages that set their own Open Graph tags replace the layout's whole set,
// so they spread these back in.
export const openGraphBase = {
  siteName: "moudy",
  locale: siteConfig.locale,
};

// The site's share card (app/opengraph-image.png), for pages without a cover.
export const shareImage = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "moudy — Great support isn't a cost. It's how you keep people.",
};
