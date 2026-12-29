import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const supabaseInternalUrl = process.env.SUPABASE_INTERNAL_URL;

/**
 * With NEXT_PUBLIC_DEMO=1 `pnpm build` makes plain files for GitHub Pages in `out`.
 * The pages and the API stay the same. What needs a server is replaced by src/demo.
 */
const DEMO_FILES = {
  "~/server/db": "db.ts",
  "~/lib/supabase/client": "supabase.ts",
  "~/lib/supabase/server": "supabase.ts",
  "~/lib/email": "email.ts",
  "~/emails/Assigned": "email.ts",
  "~/emails/StatusChanged": "email.ts",
  "@react-email/render": "email.ts",
};

const demo: NextConfig = {
  output: "export",
  basePath: "/status-check",
  trailingSlash: true,
  // Leaves out route.ts and middleware.ts: a static site cannot run them.
  // Two items, because Next.js loses the dot of a single one.
  pageExtensions: ["tsx", "jsx"],
  webpack(config, { webpack }) {
    for (const [name, file] of Object.entries(DEMO_FILES)) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(
          new RegExp(`^${name}$`),
          fileURLToPath(new URL(`./src/demo/${file}`, import.meta.url)),
        ),
      );
    }
    // PGlite has a branch for Node that a browser never reaches.
    config.plugins.push(new webpack.IgnorePlugin({ resourceRegExp: /^node:/, contextRegExp: /pglite/ }));
    config.module.rules.push({ test: /\.sql$/, type: "asset/source" });
    return config;
  },
};

const config: NextConfig = {
  // Always defined, so that the usual build drops the branches of the demo.
  env: { NEXT_PUBLIC_DEMO: process.env.NEXT_PUBLIC_DEMO ?? "" },
  // standalone output is only needed for Docker self-hosted; Vercel handles its own output
  ...(supabaseInternalUrl && {
    output: "standalone" as const,
    outputFileTracingRoot: process.cwd(),
  }),
  eslint: {
    ignoreDuringBuilds: true,
  },
  // proxy /auth/v1/* to Kong (Docker only); on Vercel clients talk directly to Supabase Cloud
  ...(supabaseInternalUrl && {
    async rewrites() {
      return [
        {
          source: "/auth/v1/:path*",
          destination: `${supabaseInternalUrl}/auth/v1/:path*`,
        },
      ];
    },
  }),
  ...(process.env.NEXT_PUBLIC_DEMO === "1" && demo),
};

export default withNextIntl(config);
