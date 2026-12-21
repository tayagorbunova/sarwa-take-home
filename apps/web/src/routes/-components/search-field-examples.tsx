import { useState } from "react";
import { SearchField } from "@/ui/search-field/search-field.tsx";
import { GalleryExample, GalleryExamples } from "./gallery.tsx";
import styles from "./search-field-examples.module.css";

type SearchFieldExampleProps = {
  label: string;
  initialValue: string;
  disabled?: boolean;
};

function SearchFieldExample({ label, initialValue, disabled = false }: SearchFieldExampleProps) {
  const [value, setValue] = useState(initialValue);

  return (
    <div className={styles.frame}>
      <SearchField
        label={label}
        clearLabel="Clear search"
        placeholder="Search by name or symbol…"
        value={value}
        onValueChange={setValue}
        disabled={disabled}
      />
    </div>
  );
}

export function SearchFieldExamples() {
  return (
    <GalleryExamples layout="grid">
      <GalleryExample caption="Empty">
        <SearchFieldExample label="Search example" initialValue="" />
      </GalleryExample>
      <GalleryExample caption="With a search">
        <SearchFieldExample label="Search example with text" initialValue="Apple" />
      </GalleryExample>
      <GalleryExample caption="Disabled">
        <SearchFieldExample label="Disabled search example" initialValue="Apple" disabled />
      </GalleryExample>
    </GalleryExamples>
  );
}
