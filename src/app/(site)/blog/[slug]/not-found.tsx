import { NotFoundContent } from "@/components/content/not-found-content";

export default function NotFound() {
  return <NotFoundContent what="post" back={{ href: "/blog", label: "All posts" }} />;
}
