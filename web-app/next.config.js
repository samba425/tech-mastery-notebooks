/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production'

const nextConfig = {
  reactStrictMode: true,
  // Enable static export for GitLab Pages deployment
  output: 'export',
  // Disable image optimization for static export
  images: {
    unoptimized: true,
  },
  // GitHub Pages serves the site from the repo name. Local `next dev` stays at /.
  ...(isDev ? {} : { basePath: '/tech-mastery-notebooks' }),
  webpack: (config) => {
    config.resolve.fallback = { fs: false, path: false };
    return config;
  },
}

module.exports = nextConfig
