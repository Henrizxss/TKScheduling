import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { InstallGuide } from "@/components/install-guide";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "TK Agendamentos",
  description: "Agenda, clientes e financeiro da loja",
  icons: {
    icon: [
      { url: "/assets/tk-icone-app.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/assets/tk-icone-app.png", type: "image/png", sizes: "1536x1536" },
    ],
    apple: [{ url: "/assets/tk-icone-app.png", sizes: "1536x1536", type: "image/png" }],
  },
};
export const viewport: Viewport = { themeColor: "#101826" };

const temaInicial = `try{if(localStorage.getItem('tk-theme')!=='light')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body>
        {children}
        <InstallGuide />
      </body>
    </html>
  );
}
