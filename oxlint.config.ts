import { existsSync, readdirSync } from "node:fs";
import { defineConfig, type OxlintOverride } from "oxlint";
import sharedConfig from "taya-dev-standards/oxlint";

type ImportPattern = { group: string[]; message: string };

const WEB_SOURCE = "apps/web/src";

const ROUTE_PRIVATE_PREFIX = "-";

const FEATURES_FOLDER = new URL(`./${WEB_SOURCE}/features/`, import.meta.url);

const ROUTE_IMPORTS: ImportPattern = {
  group: ["@/routes", "@/routes/**"],
  message: "Only the router uses routes. Move shared code down into features, market or shared.",
};

const FEATURE_IMPORTS: ImportPattern = {
  group: ["@/features", "@/features/**"],
  message: "Market, ui and shared code never import features.",
};

const MARKET_IMPORTS: ImportPattern = {
  group: ["@/market", "@/market/**"],
  message: "Ui and shared code never import the market layer.",
};

const UI_IMPORTS: ImportPattern = {
  group: ["@/ui", "@/ui/**"],
  message:
    "Shared code never imports ui: components build on shared code, not the other way round.",
};

const BASE_UI_IMPORTS: ImportPattern = {
  group: ["@base-ui/react", "@base-ui/react/**"],
  message: "Use Base UI only inside src/ui; import the ui component instead.",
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

const LAB_STYLE_RULES_OFF: OxlintOverride["rules"] = {
  curly: "off",
  "import/no-relative-parent-imports": "off",
  "no-nested-ternary": "off",
  "no-restricted-imports": "off",
  "no-use-before-define": "off",
  "standards/no-comments": "off",
  "standards/no-hard-coded-id": "off",
  "standards/no-jsx-ternary": "off",
};

export default defineConfig({
  extends: [sharedConfig],
  ignorePatterns: [`${WEB_SOURCE}/routeTree.gen.ts`],
  overrides: [
    {
      files: [`${WEB_SOURCE}/**`],
      rules: {
        "import/no-relative-parent-imports": "error",
        ...restrictImports(BASE_UI_IMPORTS),
      },
    },
    {
      files: inWebSource("routes"),
      rules: restrictImports(FEATURE_INTERNAL_IMPORTS, BASE_UI_IMPORTS),
    },
    {
      files: inWebSource(`routes/**/${ROUTE_PRIVATE_PREFIX}*`),
      rules: { "standards/kebab-case-folders": "off" },
    },
    {
      files: inWebSource("routes/lab"),
      rules: LAB_STYLE_RULES_OFF,
    },
    {
      files: inWebSource("features"),
      rules: restrictImports(ROUTE_IMPORTS, FEATURE_IMPORTS, BASE_UI_IMPORTS),
    },
    ...featureNames().map((feature) => ({
      files: inWebSource(`features/${feature}`),
      rules: restrictImports(ROUTE_IMPORTS, otherFeatureImports(feature), BASE_UI_IMPORTS),
    })),
    {
      files: inWebSource("market"),
      rules: restrictImports(ROUTE_IMPORTS, FEATURE_IMPORTS, BASE_UI_IMPORTS),
    },
    {
      files: inWebSource("ui"),
      rules: restrictImports(ROUTE_IMPORTS, FEATURE_IMPORTS, MARKET_IMPORTS),
    },
    {
      files: inWebSource("shared"),
      rules: restrictImports(
        ROUTE_IMPORTS,
        FEATURE_IMPORTS,
        MARKET_IMPORTS,
        UI_IMPORTS,
        BASE_UI_IMPORTS,
      ),
    },
  ],
});
