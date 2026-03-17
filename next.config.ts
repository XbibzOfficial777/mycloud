import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't use standalone output for Netlify/Vercel deployment
  // The Netlify plugin and Vercel handle the output automatically
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
