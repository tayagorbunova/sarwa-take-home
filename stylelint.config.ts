import type { Config } from "stylelint";

const LAB_STYLES = ["apps/web/src/routes/lab/**/*.css"];

const config: Config = {
  extends: ["taya-dev-standards/stylelint"],
  overrides: [
    {
      files: LAB_STYLES,
      rules: {
        "comment-pattern": null,
        "declaration-no-important": null,
        "declaration-property-unit-allowed-list": null,
        "declaration-property-value-allowed-list": null,
        "declaration-property-value-disallowed-list": null,
        "property-disallowed-list": null,
        "unit-disallowed-list": null,
      },
    },
  ],
};

export default config;
