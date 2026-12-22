export type R4Presentation = {
  kind: "project" | "call";
  kindLabel: string;
  categoryLabel?: string;
  rows: { label: string; value: string | string[] }[];
};

export default function ContactMessageDetails({ message, r4 }: { message: string; r4?: R4Presentation | null }) {
  if (!r4) return <p className="text-gray-400 leading-relaxed whitespace-pre-wrap">{message}</p>;
  return <div className="space-y-4 text-gray-300">
    <p className="font-semibold text-emerald-300">{r4.kindLabel}{r4.categoryLabel ? ` · ${r4.categoryLabel}` : ""}</p>
    <dl className="space-y-3">
      {r4.rows.map((row, index) => <div key={`${row.label}-${index}`}>
        <dt className="text-sm font-semibold text-white">{row.label}</dt>
        <dd className="whitespace-pre-wrap break-words">{Array.isArray(row.value) ? <ul className="list-disc pl-5">{row.value.map((item, itemIndex) => <li key={`${item}-${itemIndex}`}>{item}</li>)}</ul> : row.value}</dd>
      </div>)}
    </dl>
  </div>;
}
