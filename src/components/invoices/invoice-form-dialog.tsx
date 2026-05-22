"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface LineItem {
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  tvaRate: number;
}

const emptyItem: LineItem = {
  description: "",
  unit: "buc",
  quantity: 1,
  unitPrice: 0,
  tvaRate: 19,
};

interface InvoiceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: Id<"clients">;
}

export function InvoiceFormDialog({
  open,
  onOpenChange,
  clientId,
}: InvoiceFormDialogProps) {
  const createInvoice = useMutation(api.invoices.create);

  const [type, setType] = useState<"emisa" | "primita">("emisa");
  const [series, setSeries] = useState("");
  const [number, setNumber] = useState("");
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [dueDate, setDueDate] = useState("");
  const [counterpartyName, setCounterpartyName] = useState("");
  const [counterpartyCui, setCounterpartyCui] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ ...emptyItem }]);
  const [loading, setLoading] = useState(false);

  const updateItem = (index: number, field: keyof LineItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addItem = () => setItems((prev) => [...prev, { ...emptyItem }]);

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const computedItems = items.map((item) => {
    const totalWithoutTva = item.quantity * item.unitPrice;
    const tvaAmount = totalWithoutTva * (item.tvaRate / 100);
    return {
      ...item,
      totalWithoutTva,
      tvaAmount,
      total: totalWithoutTva + tvaAmount,
    };
  });

  const subtotal = computedItems.reduce((s, i) => s + i.totalWithoutTva, 0);
  const tvaTotal = computedItems.reduce((s, i) => s + i.tvaAmount, 0);
  const grandTotal = subtotal + tvaTotal;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("ro-RO", { style: "currency", currency: "RON" }).format(amount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!series.trim() || !number.trim() || !counterpartyName.trim()) {
      toast.error("Seria, numarul si partenerul sunt obligatorii");
      return;
    }
    if (items.some((it) => !it.description.trim() || it.unitPrice <= 0)) {
      toast.error("Completeaza descrierea si pretul pentru toate articolele");
      return;
    }

    setLoading(true);
    try {
      await createInvoice({
        clientId,
        type,
        series: series.trim(),
        number: number.trim(),
        issueDate,
        dueDate: dueDate || undefined,
        counterpartyName: counterpartyName.trim(),
        counterpartyCui: counterpartyCui.trim() || undefined,
        subtotal,
        tvaAmount: tvaTotal,
        total: grandTotal,
        status: "draft",
        notes: notes.trim() || undefined,
        items: computedItems,
      });
      toast.success("Factura creata cu succes");
      onOpenChange(false);
      // reset form
      setSeries("");
      setNumber("");
      setCounterpartyName("");
      setCounterpartyCui("");
      setNotes("");
      setItems([{ ...emptyItem }]);
    } catch {
      toast.error("Eroare la crearea facturii");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Factura noua</DialogTitle>
          <DialogDescription>
            Creeaza o factura emisa sau primita
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Tip factura</Label>
              <Select value={type} onValueChange={(v) => setType(v as "emisa" | "primita")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="emisa">Emisa</SelectItem>
                  <SelectItem value="primita">Primita</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Serie *</Label>
              <Input
                placeholder="ABC"
                value={series}
                onChange={(e) => setSeries(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Numar *</Label>
              <Input
                placeholder="001"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Data emiterii</Label>
              <Input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Partener *</Label>
              <Input
                placeholder="Denumire firma partener"
                value={counterpartyName}
                onChange={(e) => setCounterpartyName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>CUI partener</Label>
              <Input
                placeholder="RO12345678"
                value={counterpartyCui}
                onChange={(e) => setCounterpartyCui(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Scadenta</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base">Articole</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-1">
                <Plus className="h-3 w-3" />
                Adauga articol
              </Button>
            </div>

            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end rounded-lg border p-3 bg-muted/30">
                  <div className="col-span-4 space-y-1">
                    <Label className="text-xs">Descriere</Label>
                    <Input
                      placeholder="Descriere serviciu/produs"
                      value={item.description}
                      onChange={(e) => updateItem(index, "description", e.target.value)}
                    />
                  </div>
                  <div className="col-span-1 space-y-1">
                    <Label className="text-xs">UM</Label>
                    <Input
                      value={item.unit}
                      onChange={(e) => updateItem(index, "unit", e.target.value)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">Cantitate</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, "quantity", parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">Pret unitar</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(index, "unitPrice", parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">TVA %</Label>
                    <Select
                      value={item.tvaRate.toString()}
                      onValueChange={(v) => updateItem(index, "tvaRate", parseFloat(v))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="19">19%</SelectItem>
                        <SelectItem value="9">9%</SelectItem>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="0">0%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-1 flex justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => removeItem(index)}
                      disabled={items.length <= 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <div className="w-64 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">TVA:</span>
                <span>{formatCurrency(tvaTotal)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 font-bold text-base">
                <span>Total:</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notite</Label>
            <Textarea
              placeholder="Observatii suplimentare..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Anuleaza
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Se salveaza..." : "Creeaza factura"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
