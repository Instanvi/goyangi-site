import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Goyanki — Bus Tickets Cameroon",
    short_name: "Goyanki",
    description:
      "Book intercity bus tickets across Cameroon online. Pick your seat, pay with MTN MoMo or Orange Money, and board with a QR e-ticket.",
    start_url: "/en",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#8B0D0D",
    lang: "en",
    categories: ["travel", "transportation"],
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
