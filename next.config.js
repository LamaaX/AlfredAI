/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Allow Three.js and other transient deps to be transpiled correctly
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],

  // Image domains for any external AI-generated or CDN assets
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.mistral.ai',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
    ],
  },

  // Expose only safe environment variables to the browser
  env: {
    NEXT_PUBLIC_APP_NAME: 'RUE+',
    NEXT_PUBLIC_APP_VERSION: '0.1.0',
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000',
  },

  // Webpack customisations needed for Three.js / GSAP SSR safety
  webpack(config, { isServer }) {
    // Prevent Three.js canvas-related modules from running on the server
    if (isServer) {
      config.externals = [
        ...(config.externals || []),
        'canvas',
        'encoding',
      ];
    }

    // GSAP imports work without aliases in Next.js 14 (ESM-aware bundler)
    // Aliases removed — require.resolve breaks on fresh installs before
    // node_modules exist. GSAP plugins are imported directly in hook files.

    return config;
  },

  // Headers for API proxy security
  async headers() {
    return [
      {
        // General security headers for all API routes
        source: '/api/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options',        value: 'DENY'    },
          { key: 'X-XSS-Protection',       value: '1; mode=block' },
        ],
      },
      {
        // SSE-specific: prevent nginx / proxies from buffering the stream
        source: '/api/ask',
        headers: [
          { key: 'X-Accel-Buffering', value: 'no'  },
          { key: 'Cache-Control',     value: 'no-cache, no-transform' },
          { key: 'Connection',        value: 'keep-alive' },
        ],
      },
    ];
  },

  // Rewrite /api/agent/* to the Python FastAPI backend
  async rewrites() {
    return [
      {
        source: '/api/agent/:path*',
        destination: `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'}/agent/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
