import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Attached images/documents travel inline as data URIs (see lib/runware/request.ts).
      bodySizeLimit: "50mb",
    },
  },
  async redirects() {
    return [
      {
        source: "/blog/best-free-ai-video-generators",
        destination: "/blog/best-ai-video-generators",
        permanent: true,
      },
      // Retired model pages go to their successor, so links and rankings carry over.
      {
        source: "/models/gemini-omni-flash-1-1",
        destination: "/models/gemini-omni-flash-1-2",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
