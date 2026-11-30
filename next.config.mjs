import withPWA from "next-pwa";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
  },
};

export default withPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  // Em dev, regerar o sw.js a cada compilação dispara outra compilação e a página recarrega em loop.
  disable: process.env.NODE_ENV === "development",
})(nextConfig);
