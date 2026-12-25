import { GridSkeleton } from "@/components/content/grid-skeleton";

// In a route group: a loading screen above /products/[slug] would turn its 404 into a 200.
export default function Loading() {
  return <GridSkeleton label="Loading products" />;
}
