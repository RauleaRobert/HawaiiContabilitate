"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, Building2 } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { ClientFormDialog } from "./client-form-dialog";
import { toast } from "sonner";

export function ClientsContent() {
  const clients = useQuery(api.clients.list);
  const removeClient = useMutation(api.clients.remove);

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<typeof clients extends (infer T)[] | undefined ? T | null : never>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Id<"clients"> | null>(null);

  const filtered = clients?.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.cui.toLowerCase().includes(search.toLowerCase())
  );

  const handleEdit = (client: NonNullable<typeof clients>[number]) => {
    setEditingClient(client);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await removeClient({ id: deleteConfirm });
      toast.success("Firma stearsa cu succes");
    } catch {
      toast.error("Eroare la stergerea firmei");
    }
    setDeleteConfirm(null);
  };

  const handleFormClose = (open: boolean) => {
    setFormOpen(open);
    if (!open) setEditingClient(null);
  };

  if (!clients) {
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
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">Firme client</h1>
          <p className="text-muted-foreground">
            Gestioneaza firmele pentru care faci contabilitate
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Adauga firma
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cauta dupa nume sau CUI..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {filtered?.length ?? 0} firme
        </p>
      </div>

      {filtered && filtered.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Denumire</TableHead>
                  <TableHead>CUI</TableHead>
                  <TableHead>Oras</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>TVA</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((client) => (
                  <TableRow key={client._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                          <Building2 className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium">{client.name}</div>
                          {client.registrationNumber && (
                            <div className="text-xs text-muted-foreground">
                              {client.registrationNumber}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {client.cui}
                    </TableCell>
                    <TableCell>
                      {client.city
                        ? `${client.city}${client.county ? `, ${client.county}` : ""}`
                        : "-"}
                    </TableCell>
                    <TableCell>
                      {client.contactPerson ? (
                        <div>
                          <div className="text-sm">{client.contactPerson}</div>
                          {client.contactPhone && (
                            <div className="text-xs text-muted-foreground">
                              {client.contactPhone}
                            </div>
                          )}
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={client.isVatPayer ? "default" : "secondary"}>
                        {client.isVatPayer ? "Da" : "Nu"}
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
                          <DropdownMenuItem onClick={() => handleEdit(client)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Editeaza
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeleteConfirm(client._id)}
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
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d4873f]/10 mb-4">
              <Building2 className="h-8 w-8 text-[#d4873f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">
              {search ? "Niciun rezultat" : "Nicio firma adaugata"}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              {search
                ? "Incearca alte cuvinte de cautare"
                : "Adauga prima ta firma client pentru a incepe"}
            </p>
            {!search && (
              <Button onClick={() => setFormOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Adauga firma
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <ClientFormDialog
        open={formOpen}
        onOpenChange={handleFormClose}
        editingClient={editingClient}
      />

      <Dialog
        open={deleteConfirm !== null}
        onOpenChange={(open) => !open && setDeleteConfirm(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirma stergerea</DialogTitle>
            <DialogDescription>
              Esti sigur ca vrei sa stergi aceasta firma? Actiunea este
              ireversibila si va sterge toate datele asociate.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Anuleaza
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Sterge firma
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
