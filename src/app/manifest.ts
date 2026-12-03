import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TK Agendamentos",
    short_name: "TK",
    start_url: "/",
    display: "standalone",
    background_color: "#101826",
    theme_color: "#101826",
    icons: [
      { src: "/assets/tk-icone-app.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/assets/tk-icone-app.png", sizes: "1536x1536", type: "image/png" },
    ],
  };
}
