import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera una carpeta .next/standalone con lo mínimo para ejecutar la app.
  // La usa el Dockerfile para que la imagen sea pequeña.
  output: "standalone",
  // Turbopack (el empaquetador de Next.js) procesa los .css con Tailwind.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
