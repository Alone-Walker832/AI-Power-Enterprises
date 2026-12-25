import { NotFoundContent } from "@/components/content/not-found-content";

export default function NotFound() {
  return <NotFoundContent what="product" back={{ href: "/products", label: "All products" }} />;
}
