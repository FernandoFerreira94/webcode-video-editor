/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  agentRules: false, // as regras do projeto ficam no CLAUDE.md; sem isto o "next dev" cria um AGENTS.md
  experimental: { agentUpgrade: false },
  // O editor é uma ferramenta local: lê e grava projects/ no disco.
};

export default nextConfig;
