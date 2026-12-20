import { GallerySection } from "./gallery-section.tsx";
import { readToken } from "./read-token.ts";
import { TokenList, TokenRow } from "./token-list.tsx";

const FONTS = [
  { name: "--font-sans", use: "All text: Google Sans Flex, or the system font until it loads" },
  { name: "--font-mono", use: "Token names on this page" },
];

const ROLES = [
  { role: "headline-large", use: "The page title" },
  { role: "headline-small", use: "Section titles" },
  { role: "body-large", use: "Body text" },
  { role: "body-medium", use: "Captions and descriptions" },
  { role: "body-small", use: "Toasts" },
  { role: "label-large", use: "Controls" },
];

function describeRole(role: string, use: string) {
  const size = readToken(`--font-size-${role}`);
  const lineHeight = readToken(`--line-height-${role}`);
  const letterSpacing = readToken(`--letter-spacing-${role}`);

  return `${use}: ${size}, line height ${lineHeight}, letter spacing ${letterSpacing}`;
}

export function TypeSection() {
  return (
    <GallerySection
      title="Type"
      description="Google Sans Flex in medium weight. Each role sets a size, a line height and a slightly tighter letter spacing, in tokens named like --line-height-body-large."
    >
      <TokenList>
        {FONTS.map((font) => (
          <TokenRow
            key={font.name}
            name={font.name}
            detail={font.use}
            sample={
              <span aria-hidden="true" style={{ fontFamily: `var(${font.name})` }}>
                Aa
              </span>
            }
          />
        ))}
        <TokenRow
          name="--font-weight-medium"
          detail={`All text: ${readToken("--font-weight-medium")}`}
          sample={
            <span aria-hidden="true" style={{ fontWeight: "var(--font-weight-medium)" }}>
              Aa
            </span>
          }
        />
        {ROLES.map((type) => (
          <TokenRow
            key={type.role}
            name={`--font-size-${type.role}`}
            detail={describeRole(type.role, type.use)}
            sample={
              <span
                aria-hidden="true"
                style={{
                  fontSize: `var(--font-size-${type.role})`,
                  lineHeight: `var(--line-height-${type.role})`,
                  letterSpacing: `var(--letter-spacing-${type.role})`,
                }}
              >
                Aa
              </span>
            }
          />
        ))}
      </TokenList>
    </GallerySection>
  );
}
