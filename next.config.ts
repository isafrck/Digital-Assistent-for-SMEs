import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Google client runs on the Node runtime only; keep it out of the bundle.
  serverExternalPackages: ["@googleapis/sheets"],
  // Don't generate AGENTS.md: the repo already has CLAUDE.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
