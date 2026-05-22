"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSelectedClient } from "@/lib/use-selected-client";
import {
  Plus,
  Search,
  MoreHorizontal,
  Trash2,
  FileText,
  CheckCircle,
  Send,
  Clock,
  XCircle,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { InvoiceFormDialog } from "./invoice-form-dialog";
import { toast } from "sonner";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency: "RON",
  }).format(amount);
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  draft: { label: "Ciorna", variant: "secondary", icon: FileText },
  sent: { label: "Trimisa", variant: "default", icon: Send },
  paid: { label: "Platita", variant: "outline", icon: CheckCircle },
  overdue: { label: "Restanta", variant: "destructive", icon: Clock },
  cancelled: { label: "Anulata", variant: "secondary", icon: XCircle },
};

export function InvoicesContent() {
  const { selectedClientId, selectedClient } = useSelectedClient();
  const invoices = useQuery(
    api.invoices.listByClient,
    selectedClientId ? { clientId: selectedClientId } : "skip"
  );
  const updateStatus = useMutation(api.invoices.updateStatus);
  const removeInvoice = useMutation(api.invoices.remove);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "emisa" | "primita">("all");
  const [formOpen, setFormOpen] = useState(false);

  const filtered = invoices?.filter((inv) => {
    const matchesSearch =
      inv.counterpartyName.toLowerCase().includes(search.toLowerCase()) ||
      inv.number.toLowerCase().includes(search.toLowerCase()) ||
      inv.series.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || inv.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleStatusChange = async (id: typeof invoices extends (infer T)[] | undefined ? T extends { _id: infer I } ? I : never : never, status: "draft" | "sent" | "paid" | "overdue" | "cancelled") => {
    try {
      await updateStatus({ id, status });
      toast.success("Status actualizat");
    } catch {
      toast.error("Eroare la actualizare");
    }
  };

  const handleDelete = async (id: typeof invoices extends (infer T)[] | undefined ? T extends { _id: infer I } ? I : never : never) => {
    try {
      await removeInvoice({ id });
      toast.success("Factura stearsa");
    } catch {
      toast.error("Eroare la stergere");
    }
  };

  if (!selectedClientId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Facturi</h1>
          <p className="text-muted-foreground">
            Gestioneaza facturile emise si primite
          </p>
        </div>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">Selecteaza o firma</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Alege o firma din meniul din partea de sus pentru a vedea facturile
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!invoices) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Se incarca...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Facturi</h1>
          <p className="text-muted-foreground">
            {selectedClient?.name} &mdash; Facturi emise si primite
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Factura noua
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cauta dupa partener sau numar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as "all" | "emisa" | "primita")}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toate</SelectItem>
            <SelectItem value="emisa">Emise</SelectItem>
            <SelectItem value="primita">Primite</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          {filtered?.length ?? 0} facturi
        </p>
      </div>

      {filtered && filtered.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Serie / Nr</TableHead>
                  <TableHead>Tip</TableHead>
                  <TableHead>Partener</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((inv) => {
                  const sc = statusConfig[inv.status] ?? statusConfig.draft;
                  const StatusIcon = sc.icon;
                  return (
                    <TableRow key={inv._id}>
                      <TableCell className="font-mono text-sm">
                        {inv.series} {inv.number}
                      </TableCell>
                      <TableCell>
                        <Badge variant={inv.type === "emisa" ? "default" : "outline"}>
                          {inv.type === "emisa" ? "Emisa" : "Primita"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="text-sm font-medium">{inv.counterpartyName}</div>
                          {inv.counterpartyCui && (
                            <div className="text-xs text-muted-foreground">CUI: {inv.counterpartyCui}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{inv.issueDate}</TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(inv.total)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={sc.variant} className="gap-1">
                          <StatusIcon className="h-3 w-3" />
                          {sc.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleStatusChange(inv._id, "sent")}>
                              <Send className="mr-2 h-4 w-4" />
                              Marcheaza trimisa
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStatusChange(inv._id, "paid")}>
                              <CheckCircle className="mr-2 h-4 w-4" />
                              Marcheaza platita
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleDelete(inv._id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Sterge
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">
              {search || typeFilter !== "all" ? "Niciun rezultat" : "Nicio factura"}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              {search || typeFilter !== "all"
                ? "Incearca alte filtre"
                : "Adauga prima factura pentru aceasta firma"}
            </p>
            {!search && typeFilter === "all" && (
              <Button onClick={() => setFormOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Factura noua
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {selectedClientId && (
        <InvoiceFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          clientId={selectedClientId}
        />
      )}
    </div>
  );
}
