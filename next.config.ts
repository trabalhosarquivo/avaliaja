import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    // permite enviar a foto do produto (até 5 MB) pelo formulário
    serverActions: { bodySizeLimit: '6mb' },
  },
}

export default nextConfig
