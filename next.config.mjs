/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  agentRules: false, // as regras do projeto ficam no CLAUDE.md; sem isto o "next dev" cria um AGENTS.md
  // workerThreads: os workers do Next (ex.: "static paths worker") rodam como threads em vez de
  // processos filhos. No Windows com centenas de processos node abertos, o filho morre com
  // 0xC0000142 (falha de inicialização de DLL).
  experimental: { agentUpgrade: false, workerThreads: true },
  // O editor é uma ferramenta local: lê e grava projects/ no disco.
};

export default nextConfig;
