import { useState } from "react";
import { SearchField } from "@/ui/search-field/search-field.tsx";
import { GalleryExample, GalleryExamples, GallerySection } from "./gallery-section.tsx";
import styles from "./search-field-section.module.css";

type Example = {
  caption: string;
  label: string;
  placeholder: string;
  initialValue: string;
};

const EXAMPLES: readonly Example[] = [
  {
    caption: "Empty",
    label: "Search example",
    placeholder: "Search by name or symbol…",
    initialValue: "",
  },
  {
    caption: "With a search",
    label: "Search example with text",
    placeholder: "Search by name or symbol…",
    initialValue: "Apple",
  },
  {
    caption: "Stress: a search longer than the field",
    label: "Search example with long text",
    placeholder: "Search by name or symbol…",
    initialValue: "Supercalifragilisticexpialidocious and even longer than the field",
  },
  {
    caption: "Stress: a placeholder longer than the field",
    label: "Search example with a long placeholder",
    placeholder: "Search every stock and fund by its full name, its symbol or its exchange…",
    initialValue: "",
  },
];

function SearchFieldExample({ label, placeholder, initialValue }: Omit<Example, "caption">) {
  const [value, setValue] = useState(initialValue);

  return (
    <div className={styles.frame}>
      <SearchField
        label={label}
        clearLabel="Clear search"
        placeholder={placeholder}
        value={value}
        onValueChange={setValue}
      />
    </div>
  );
}

export function SearchFieldSection() {
  return (
    <GallerySection
      title="Search field"
      description="A box to search a list as you type, with a magnifying glass. Its label is for screen readers; the placeholder shows what to type. Once there’s text, a cross clears it and puts the cursor back in the box. Type in a field, or tab to it, to see its other states."
    >
      <GalleryExamples layout="column">
        {EXAMPLES.map((example) => (
          <GalleryExample key={example.caption} caption={example.caption}>
            <SearchFieldExample
              label={example.label}
              placeholder={example.placeholder}
              initialValue={example.initialValue}
            />
          </GalleryExample>
        ))}
      </GalleryExamples>
    </GallerySection>
  );
}
