export default {
  output: "export",
  assetPrefix: process.env.NEXT_PUBLIC_JQUIZ_ROOT || "",
  devIndicators: false,
  experimental: { cpus: 2 },
  turbopack: { root: process.cwd() },
};
