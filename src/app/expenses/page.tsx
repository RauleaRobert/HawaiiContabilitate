import { AppShell } from "@/components/layout/app-shell";
import { ExpensesContent } from "@/components/expenses/expenses-content";

export default function ExpensesPage() {
  return (
    <AppShell>
      <ExpensesContent />
    </AppShell>
  );
}
