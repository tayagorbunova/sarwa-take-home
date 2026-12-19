import { existsSync, readdirSync } from "node:fs";
import { defineConfig, type OxlintOverride } from "oxlint";
import sharedConfig from "taya-dev-standards/oxlint";

type ImportPattern = { group: string[]; message: string };

const WEB_SOURCE = "apps/web/src";

const FEATURES_FOLDER = new URL(`./${WEB_SOURCE}/features/`, import.meta.url);

const ROUTE_IMPORTS: ImportPattern = {
  group: ["@/routes", "@/routes/**"],
  message: "Only the router uses routes. Move shared code down into features, market or shared.",
};

const FEATURE_IMPORTS: ImportPattern = {
  group: ["@/features", "@/features/**"],
  message: "Market and shared code never import features.",
};

const MARKET_IMPORTS: ImportPattern = {
  group: ["@/market", "@/market/**"],
  message: "Shared code never imports the market layer.",
};

const FEATURE_INTERNAL_IMPORTS: ImportPattern = {
  group: ["@/features/*/**"],
  message: "Import a feature through its index: @/features/<name>.",
};

function featureNames() {
  if (!existsSync(FEATURES_FOLDER)) {
    return [];
  }

  return readdirSync(FEATURES_FOLDER, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function otherFeatureImports(feature: string): ImportPattern {
  const others = featureNames().filter((name) => name !== feature);

  return {
    group: others.flatMap((name) => [`@/features/${name}`, `@/features/${name}/**`]),
    message: "Features never import each other. Move shared code down into market or shared.",
  };
}

function restrictImports(...patterns: ImportPattern[]): OxlintOverride["rules"] {
  return { "no-restricted-imports": ["error", { patterns }] };
}

function inWebSource(folder: string) {
  return [`${WEB_SOURCE}/${folder}/**`];
}

export default defineConfig({
  extends: [sharedConfig],
  ignorePatterns: [`${WEB_SOURCE}/routeTree.gen.ts`],
  overrides: [
    {
      files: [`${WEB_SOURCE}/**`],
      rules: { "import/no-relative-parent-imports": "error" },
    },
    {
      files: inWebSource("routes"),
      rules: restrictImports(FEATURE_INTERNAL_IMPORTS),
    },
    {
      files: inWebSource("features"),
      rules: restrictImports(ROUTE_IMPORTS, FEATURE_IMPORTS),
    },
    ...featureNames().map((feature) => ({
      files: inWebSource(`features/${feature}`),
      rules: restrictImports(ROUTE_IMPORTS, otherFeatureImports(feature)),
    })),
    {
      files: inWebSource("market"),
      rules: restrictImports(ROUTE_IMPORTS, FEATURE_IMPORTS),
    },
    {
      files: inWebSource("shared"),
      rules: restrictImports(ROUTE_IMPORTS, FEATURE_IMPORTS, MARKET_IMPORTS),
    },
  ],
});
