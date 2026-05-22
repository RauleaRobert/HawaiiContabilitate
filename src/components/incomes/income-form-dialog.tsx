"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { toast } from "sonner";

interface IncomeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: Id<"clients">;
  isVatPayer: boolean;
}

export function IncomeFormDialog({
  open,
  onOpenChange,
  clientId,
  isVatPayer,
}: IncomeFormDialogProps) {
  const createIncome = useMutation(api.incomes.create);
  const categories = useQuery(api.categories.listByType, { type: "income" });

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [payer, setPayer] = useState("");
  const [documentRef, setDocumentRef] = useState("");
  const [amount, setAmount] = useState(0);
  const [tvaRate, setTvaRate] = useState(isVatPayer ? 19 : 0);
  const [loading, setLoading] = useState(false);

  const tvaAmount = isVatPayer ? amount * (tvaRate / 100) : 0;
  const total = amount + tvaAmount;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("ro-RO", { style: "currency", currency: "RON" }).format(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !description.trim()) {
      toast.error("Categoria si descrierea sunt obligatorii");
      return;
    }
    if (amount <= 0) {
      toast.error("Suma trebuie sa fie mai mare decat 0");
      return;
    }
    setLoading(true);
    try {
      await createIncome({
        clientId,
        date,
        category,
        description: description.trim(),
        payer: payer.trim() || undefined,
        documentRef: documentRef.trim() || undefined,
        amount,
        tvaAmount,
        total,
        tvaRate: isVatPayer ? tvaRate : 0,
        source: "manual",
      });
      toast.success("Incasare inregistrata");
      onOpenChange(false);
      setDescription("");
      setPayer("");
      setDocumentRef("");
      setAmount(0);
    } catch {
      toast.error("Eroare la inregistrare");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Incasare noua</DialogTitle>
          <DialogDescription>
            Inregistreaza o incasare (numerar, POS, transfer)
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data *</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Categorie *</Label>
              <Select value={category} onValueChange={(v) => v && setCategory(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecteaza..." />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((cat) => (
                    <SelectItem key={cat._id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                  {(!categories || categories.length === 0) && (
                    <>
                      <SelectItem value="Servicii">Servicii</SelectItem>
                      <SelectItem value="Vanzari marfuri">Vanzari marfuri</SelectItem>
                      <SelectItem value="Altele">Altele</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Descriere *</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Platitor</Label>
              <Input value={payer} onChange={(e) => setPayer(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Nr. document</Label>
              <Input value={documentRef} onChange={(e) => setDocumentRef(e.target.value)} />
            </div>
          </div>

          <div className={`grid gap-4 ${isVatPayer ? "grid-cols-2" : "grid-cols-1"}`}>
            <div className="space-y-2">
              <Label>{isVatPayer ? "Suma (fara TVA) *" : "Suma *"}</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                required
              />
            </div>
            {isVatPayer && (
              <div className="space-y-2">
                <Label>TVA %</Label>
                <Select value={tvaRate.toString()} onValueChange={(v) => v && setTvaRate(parseFloat(v))}>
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
            )}
          </div>

          <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Suma:</span>
              <span>{formatCurrency(amount)}</span>
            </div>
            {isVatPayer && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">TVA ({tvaRate}%):</span>
                <span>{formatCurrency(tvaAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold border-t pt-1">
              <span>Total:</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Anuleaza
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Se salveaza..." : "Inregistreaza"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
