"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSelectedClient } from "@/lib/use-selected-client";
import { MonthPicker, getCurrentPeriod, formatPeriod } from "@/components/ui/month-picker";
import {
  Plus,
  Search,
  MoreHorizontal,
  Trash2,
  Receipt,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent } from "@/components/ui/card";
import { ExpenseFormDialog } from "./expense-form-dialog";
import { toast } from "sonner";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency: "RON",
  }).format(amount);
}

export function ExpensesContent() {
  const { selectedClientId, selectedClient } = useSelectedClient();
  const [period, setPeriod] = useState(getCurrentPeriod());
  const expenses = useQuery(
    api.expensesByMonth.list,
    selectedClientId ? { clientId: selectedClientId, period } : "skip"
  );
  const removeExpense = useMutation(api.expenses.remove);

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const filtered = expenses?.filter(
    (exp) =>
      exp.description.toLowerCase().includes(search.toLowerCase()) ||
      exp.category.toLowerCase().includes(search.toLowerCase()) ||
      (exp.supplier && exp.supplier.toLowerCase().includes(search.toLowerCase()))
  );

  const handleDelete = async (id: typeof expenses extends (infer T)[] | undefined ? T extends { _id: infer I } ? I : never : never) => {
    try {
      await removeExpense({ id });
      toast.success("Cheltuiala stearsa");
    } catch {
      toast.error("Eroare la stergere");
    }
  };

  if (!selectedClientId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">Cheltuieli</h1>
          <p className="text-muted-foreground">
            Inregistreaza si gestioneaza cheltuielile
          </p>
        </div>
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d4873f]/10 mb-4">
              <Receipt className="h-8 w-8 text-[#d4873f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">Selecteaza o firma</h3>
            <p className="text-sm text-muted-foreground mt-2 text-center max-w-sm">
              Alege o firma din meniul din partea de sus pentru a vedea cheltuielile
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!expenses) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Se incarca...</div>
      </div>
    );
  }

  const totalExpenses = filtered?.reduce((s, e) => s + e.total, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">Cheltuieli</h1>
          <p className="text-muted-foreground">
            {selectedClient?.name} &mdash; {formatPeriod(period)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <MonthPicker value={period} onChange={setPeriod} />
          <Button onClick={() => setFormOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Cheltuiala noua
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cauta dupa descriere, categorie sau furnizor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {filtered?.length ?? 0} cheltuieli &middot; Total: {formatCurrency(totalExpenses)}
        </p>
      </div>

      {filtered && filtered.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Categorie</TableHead>
                  <TableHead>Descriere</TableHead>
                  <TableHead>Furnizor</TableHead>
                  <TableHead>Suma</TableHead>
                  <TableHead>TVA</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((exp) => (
                  <TableRow key={exp._id}>
                    <TableCell className="text-sm">{exp.date}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{exp.category}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {exp.description}
                    </TableCell>
                    <TableCell className="text-sm">
                      {exp.supplier || "-"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatCurrency(exp.amount)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatCurrency(exp.tvaAmount)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatCurrency(exp.total)}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleDelete(exp._id)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Sterge
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Receipt className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">
              {search ? "Niciun rezultat" : "Nicio cheltuiala"}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              {search
                ? "Incearca alte cuvinte de cautare"
                : "Adauga prima cheltuiala pentru aceasta firma"}
            </p>
            {!search && (
              <Button onClick={() => setFormOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Cheltuiala noua
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {selectedClientId && (
        <ExpenseFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          clientId={selectedClientId}
        />
      )}
    </div>
  );
}
