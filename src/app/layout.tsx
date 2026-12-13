import type { Metadata } from "next";
import { Bebas_Neue, DM_Sans } from "next/font/google";
import "./globals.css";
import { SERVER_BASE_URL } from "@/lib/base-url";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";

const bebasNeue = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Meu Craque — Perfil Oficial de Atleta de Futebol",
  description: "Organize seu currículo esportivo, adicione links dos seus lances e compartilhe seu perfil com a comunidade do futebol.",
  keywords: [
    "perfil atleta futebol", "scout futebol brasil", "avaliação atleta",
    "futebol de base", "ser descoberto futebol", "ranking atletas",
    "treinador futebol", "meu craque",
  ],
  authors: [{ name: "Meu Craque" }],
  metadataBase: new URL(SERVER_BASE_URL),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: SERVER_BASE_URL,
    siteName: "Meu Craque",
    title: "Meu Craque — Perfil Oficial de Atleta de Futebol",
    description: "Seu currículo esportivo, seus lances e sua trajetória em um perfil para compartilhar.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Meu Craque — Perfil Oficial de Atleta",
    description: "Crie seu perfil e seja descoberto por scouts e clubes.",
    images: ["/opengraph-image"],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Meu Craque",
    startupImage: "/icons/icon-512.png",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    apple: "/icons/icon-192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${bebasNeue.variable} ${dmSans.variable} antialiased`}
    >
      <body className="mc-site font-[family-name:var(--font-dm-sans)]">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}