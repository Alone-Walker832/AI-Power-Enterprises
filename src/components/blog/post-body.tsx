import { parseBody } from "@/lib/public-map";

/** Plain text laid out as headings, lists and paragraphs. No HTML from the database is used. */
export function PostBody({ body }: { body: string }) {
  return (
    <div className="space-y-5 text-base leading-[1.75] text-foreground/90">
      {parseBody(body).map((block, index) => {
        if (block.kind === "heading") {
          const Heading = block.level === 2 ? "h2" : "h3";
          return (
            <Heading
              key={index}
              className={
                block.level === 2
                  ? "pt-4 font-display text-2xl font-bold"
                  : "pt-2 font-display text-lg font-bold"
              }
            >
              {block.text}
            </Heading>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-primary">
              {block.items.map((item, at) => (
                <li key={at}>{item}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{block.text}</p>;
      })}
    </div>
  );
}
