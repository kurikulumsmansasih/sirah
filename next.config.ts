import type { NextConfig } from 'next';

function buildAllowedFrameAncestors(): string {
  const baseAncestors = [
    "'self'",
    'https://smansasihsmart.online',
    'https://www.smansasihsmart.online',
  ];

  const extra = (process.env.NEXT_PUBLIC_ALLOWED_FRAME_ANCESTORS ?? '')
    .split(/[\s,]+/)
    .map((origin) => origin.trim())
    .filter((origin) => /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(origin));

  return Array.from(new Set([...baseAncestors, ...extra])).join(' ');
}

const cspFrameAncestors = `frame-ancestors ${buildAllowedFrameAncestors()}`;

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: cspFrameAncestors,
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
