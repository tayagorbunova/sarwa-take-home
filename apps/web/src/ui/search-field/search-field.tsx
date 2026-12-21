import { Input } from "@base-ui/react/input";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { IconButton } from "@/ui/button/button.tsx";
import styles from "./search-field.module.css";

type SearchFieldProps = {
  label: string;
  clearLabel: string;
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
};

export function SearchField({
  label,
  clearLabel,
  placeholder,
  value,
  onValueChange,
  disabled = false,
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function clear() {
    onValueChange("");
    inputRef.current?.focus();
  }

  return (
    <search aria-label={label} className={styles.field}>
      <MagnifyingGlassIcon aria-hidden="true" className={styles.icon} />
      <Input
        ref={inputRef}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onValueChange={(next) => onValueChange(next)}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        disabled={disabled}
        className={styles.input}
      />
      {value !== "" && (
        <span className={styles.clear}>
          <IconButton
            label={clearLabel}
            icon={XIcon}
            size="small"
            disabled={disabled}
            onClick={clear}
          />
        </span>
      )}
    </search>
  );
}
