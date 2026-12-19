import type { ComponentProps, ReactNode } from "react";

export function Field({ label, children, value }: { label: string; children: ReactNode; value?: ReactNode }) {
  return <label className="field"><span>{label}{value !== undefined && <span className="field-value" aria-hidden="true">{value}</span>}</span>{children}</label>;
}
export function Input(props: ComponentProps<"input">) { return <input className="input" {...props} />; }
export function Select(props: ComponentProps<"select">) { return <select className="input" {...props} />; }
