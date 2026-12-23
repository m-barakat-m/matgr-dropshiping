import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  // ملفات الترجمة في جذر المستودع
  outputFileTracingRoot: path.join(process.cwd(), ".."),
  outputFileTracingIncludes: { "/**": ["../locales/**/*"] },
};

export default config;
