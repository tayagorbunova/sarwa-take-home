import styles from "./section-placeholder.module.css";

const SECTIONS = {
  components: {
    title: "Components",
    lead: "The design tokens and components of the Sarwa take-home, in their main states.",
    parts: ["Colour", "Type", "Shape", "Motion", "Segmented control", "Stock row", "Price chart"],
  },
  docs: {
    title: "Docs",
    lead: "The decisions behind the app, written for reviewers.",
    parts: ["Product decisions", "Technical decisions", "How it was built with AI"],
  },
};

type SectionPlaceholderProps = {
  section: keyof typeof SECTIONS;
};

function SectionPlaceholder({ section }: SectionPlaceholderProps) {
  const content = SECTIONS[section];

  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <h1 className={styles.title}>{content.title}</h1>
        <p className={styles.lead}>{content.lead}</p>
      </div>
      <ul role="list" className={styles.parts}>
        {content.parts.map((part) => (
          <li key={part} className={styles.part}>
            {part}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ComponentsPlaceholder() {
  return <SectionPlaceholder section="components" />;
}

export function DocsPlaceholder() {
  return <SectionPlaceholder section="docs" />;
}
