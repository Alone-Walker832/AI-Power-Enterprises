/** Renders structured data. `<` is escaped so content can never close the script tag. */
export function JsonLd({ data }: { data: readonly (object | null | undefined)[] }) {
  return data.map((item, index) =>
    item ? (
      <script
        key={index}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }}
      />
    ) : null,
  );
}
