import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // Magazine pictures are shrunk in the browser first; this leaves headroom.
    serverActions: { bodySizeLimit: '4mb' },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        pathname: '/vi/**',
      },
    ],
  },
};

export default nextConfig;
