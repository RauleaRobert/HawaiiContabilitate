"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSelectedClient } from "@/lib/use-selected-client";
import {
  MonthPicker,
  getCurrentPeriod,
  formatPeriod,
} from "@/components/ui/month-picker";
import { Plus, Search, MoreHorizontal, Trash2, TrendingUp } from "lucide-react";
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
import { IncomeFormDialog } from "./income-form-dialog";
import { toast } from "sonner";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency: "RON",
  }).format(amount);
}

export function IncomesContent() {
  const { selectedClientId, selectedClient } = useSelectedClient();
  const [period, setPeriod] = useState(getCurrentPeriod());
  const incomes = useQuery(
    api.incomes.listByClientAndMonth,
    selectedClientId ? { clientId: selectedClientId, period } : "skip"
  );
  const remove = useMutation(api.incomes.remove);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const filtered = incomes?.filter(
    (i) =>
      i.description.toLowerCase().includes(search.toLowerCase()) ||
      i.category.toLowerCase().includes(search.toLowerCase()) ||
      (i.payer && i.payer.toLowerCase().includes(search.toLowerCase()))
  );

  if (!selectedClientId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
            Incasari
          </h1>
          <p className="text-muted-foreground">
            Inregistreaza si gestioneaza incasarile
          </p>
        </div>
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2d8b7a]/10 mb-4">
              <TrendingUp className="h-8 w-8 text-[#2d8b7a]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">Selecteaza o firma</h3>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!incomes) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Se incarca...</div>
      </div>
    );
  }

  const total = filtered?.reduce((s, i) => s + i.total, 0) ?? 0;
  const isVatPayer = selectedClient?.isVatPayer ?? false;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
            Incasari
          </h1>
          <p className="text-muted-foreground">
            {selectedClient?.name} &mdash; {formatPeriod(period)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <MonthPicker value={period} onChange={setPeriod} />
          <Button onClick={() => setFormOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Incasare noua
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cauta..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {filtered?.length ?? 0} incasari &middot; Total: {formatCurrency(total)}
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
                  <TableHead>Platitor</TableHead>
                  <TableHead>Suma</TableHead>
                  {isVatPayer && <TableHead>TVA</TableHead>}
                  <TableHead>Total</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((i) => (
                  <TableRow key={i._id}>
                    <TableCell className="text-sm">{i.date}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{i.category}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {i.description}
                    </TableCell>
                    <TableCell className="text-sm">{i.payer || "-"}</TableCell>
                    <TableCell className="text-sm">
                      {formatCurrency(i.amount)}
                    </TableCell>
                    {isVatPayer && (
                      <TableCell className="text-sm">
                        {formatCurrency(i.tvaAmount)}
                      </TableCell>
                    )}
                    <TableCell className="font-medium">
                      {formatCurrency(i.total)}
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
                            onClick={async () => {
                              try {
                                await remove({ id: i._id });
                                toast.success("Incasare stearsa");
                              } catch {
                                toast.error("Eroare");
                              }
                            }}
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
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2d8b7a]/10 mb-4">
              <TrendingUp className="h-8 w-8 text-[#2d8b7a]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">
              {search ? "Niciun rezultat" : "Nicio incasare"}
            </h3>
            {!search && (
              <Button
                onClick={() => setFormOpen(true)}
                className="gap-2 mt-4"
              >
                <Plus className="h-4 w-4" />
                Incasare noua
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {selectedClientId && (
        <IncomeFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          clientId={selectedClientId}
          isVatPayer={isVatPayer}
        />
      )}
    </div>
  );
}
