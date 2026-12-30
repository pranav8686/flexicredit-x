import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  transpilePackages: [
    "@flexicredit/shared-types",
    "@flexicredit/utilities",
    "@flexicredit/design-tokens",
    "@flexicredit/validation",
    "@flexicredit/localization",
    "@flexicredit/financial-engine",
    "@flexicredit/simulation-engine",
    "@flexicredit/optimization-engine",
    "@flexicredit/forecasting-engine",
    "@flexicredit/fairness-engine",
    "@flexicredit/ai-contracts",
    "@flexicredit/firebase-client",
    "@flexicredit/dataset-factory",
  ],
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
      ".jsx": [".tsx", ".jsx"],
    };
    return config;
  },
};

export default nextConfig;
