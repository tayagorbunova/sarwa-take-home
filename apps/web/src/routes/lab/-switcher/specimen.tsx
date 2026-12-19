import type { ReactNode } from "react";
import styles from "./specimen.module.css";

type SpecimenProps = {
  label: string;
  children: ReactNode;
};

type PhoneFrameProps = {
  children: ReactNode;
};

export function Specimen({ label, children }: SpecimenProps) {
  return (
    <section className={styles.specimen}>
      <h2 className={styles.label}>{label}</h2>
      {children}
    </section>
  );
}

export function PhoneFrame({ children }: PhoneFrameProps) {
  return <div className={styles.phone}>{children}</div>;
}
