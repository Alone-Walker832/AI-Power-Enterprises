import { NotFoundContent } from "@/components/content/not-found-content";

export default function NotFound() {
  return <NotFoundContent what="service" back={{ href: "/services", label: "All services" }} />;
}
