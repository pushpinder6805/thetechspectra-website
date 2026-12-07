/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Content is read from disk for dynamic routes and the not-found view.
    outputFileTracingIncludes: {
      "/*": ["./content/**/*"],
    },
  },
  async redirects() {
    return [
      {
        source: "/favicon.ico",
        destination: "/images/favicon.png",
        permanent: true,
      },
      {
        source: "/favicon.png",
        destination: "/images/favicon.png",
        permanent: true,
      },
      {
        source: "/google-business-verification-help",
        destination: "/google-business-profile-verification-help",
        permanent: true,
      },
      {
        source: "/free-business-profile-audit",
        destination: "/free-google-business-profile-audit",
        permanent: true,
      },
      {
        source: "/gbp",
        destination: "/google-business-profile-services",
        permanent: true,
      },
      {
        source: "/gbp-services",
        destination: "/google-business-profile-services",
        permanent: true,
      },
      {
        source: "/gbp-setup",
        destination: "/google-business-profile-setup",
        permanent: true,
      },
      {
        source: "/gbp-optimization",
        destination: "/google-business-profile-optimization",
        permanent: true,
      },
      {
        source: "/gbp-management",
        destination: "/google-business-profile-management",
        permanent: true,
      },
    ];
  },
};
module.exports = nextConfig;
