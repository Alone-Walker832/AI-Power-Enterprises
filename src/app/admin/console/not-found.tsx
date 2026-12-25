import { EmptyState, Panel } from "@/components/admin/ui";

export default function NotFound() {
  return (
    <Panel>
      <EmptyState title="Not found">
        That record does not exist. It may have been deleted. Choose a section from the menu.
      </EmptyState>
    </Panel>
  );
}
