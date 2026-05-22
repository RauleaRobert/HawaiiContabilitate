"use client";

import { useState } from "react";
import { useAction, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Search, Loader2 } from "lucide-react";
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

interface ClientFormData {
  name: string;
  cui: string;
  registrationNumber: string;
  address: string;
  city: string;
  county: string;
  bankAccount: string;
  bankName: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  isVatPayer: boolean;
  notes: string;
}

const emptyForm: ClientFormData = {
  name: "",
  cui: "",
  registrationNumber: "",
  address: "",
  city: "",
  county: "",
  bankAccount: "",
  bankName: "",
  contactPerson: "",
  contactEmail: "",
  contactPhone: "",
  isVatPayer: false,
  notes: "",
};

interface ClientFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingClient?: {
    _id: Id<"clients">;
    name: string;
    cui: string;
    registrationNumber?: string;
    address?: string;
    city?: string;
    county?: string;
    bankAccount?: string;
    bankName?: string;
    contactPerson?: string;
    contactEmail?: string;
    contactPhone?: string;
    isVatPayer: boolean;
    notes?: string;
  } | null;
}

export function ClientFormDialog({
  open,
  onOpenChange,
  editingClient,
}: ClientFormDialogProps) {
  const createClient = useMutation(api.clients.create);
  const updateClient = useMutation(api.clients.update);
  const lookupByCui = useAction(api.clients.lookupByCui);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [form, setForm] = useState<ClientFormData>(() => {
    if (editingClient) {
      return {
        name: editingClient.name,
        cui: editingClient.cui,
        registrationNumber: editingClient.registrationNumber ?? "",
        address: editingClient.address ?? "",
        city: editingClient.city ?? "",
        county: editingClient.county ?? "",
        bankAccount: editingClient.bankAccount ?? "",
        bankName: editingClient.bankName ?? "",
        contactPerson: editingClient.contactPerson ?? "",
        contactEmail: editingClient.contactEmail ?? "",
        contactPhone: editingClient.contactPhone ?? "",
        isVatPayer: editingClient.isVatPayer,
        notes: editingClient.notes ?? "",
      };
    }
    return { ...emptyForm };
  });

  const [loading, setLoading] = useState(false);

  const handleLookup = async () => {
    const cui = form.cui.trim();
    if (!cui) {
      toast.error("Introdu CUI-ul firmei");
      return;
    }
    setLookupLoading(true);
    try {
      const data = await lookupByCui({ cui });
      if (!data) {
        toast.error("Firma nu a fost gasita la ANAF");
        return;
      }
      setForm((prev) => ({
        ...prev,
        name: data.name || prev.name,
        cui: data.cui || prev.cui,
        registrationNumber: data.registrationNumber ?? prev.registrationNumber,
        address: data.address ?? prev.address,
        city: data.city ?? prev.city,
        county: data.county ?? prev.county,
        contactPhone: data.contactPhone ?? prev.contactPhone,
        isVatPayer: data.isVatPayer,
      }));
      toast.success("Date completate din ANAF");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Eroare la cautare";
      toast.error(msg);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.cui.trim()) {
      toast.error("Numele firmei si CUI-ul sunt obligatorii");
      return;
    }

    setLoading(true);
    try {
      const data = {
        name: form.name.trim(),
        cui: form.cui.trim(),
        registrationNumber: form.registrationNumber.trim() || undefined,
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        county: form.county.trim() || undefined,
        bankAccount: form.bankAccount.trim() || undefined,
        bankName: form.bankName.trim() || undefined,
        contactPerson: form.contactPerson.trim() || undefined,
        contactEmail: form.contactEmail.trim() || undefined,
        contactPhone: form.contactPhone.trim() || undefined,
        isVatPayer: form.isVatPayer,
        notes: form.notes.trim() || undefined,
      };

      if (editingClient) {
        await updateClient({ id: editingClient._id, ...data });
        toast.success("Firma actualizata cu succes");
      } else {
        await createClient(data);
        toast.success("Firma adaugata cu succes");
      }
      onOpenChange(false);
      setForm({ ...emptyForm });
    } catch {
      toast.error("A aparut o eroare. Incearca din nou.");
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: keyof ClientFormData, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingClient ? "Editeaza firma" : "Adauga firma noua"}
          </DialogTitle>
          <DialogDescription>
            {editingClient
              ? "Modifica datele firmei client"
              : "Completeaza datele firmei pe care o gestionezi"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Denumire firma *</Label>
              <Input
                id="name"
                placeholder="SC Exemplu SRL"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cui">CUI *</Label>
              <div className="flex gap-2">
                <Input
                  id="cui"
                  placeholder="RO12345678"
                  value={form.cui}
                  onChange={(e) => updateField("cui", e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleLookup();
                    }
                  }}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleLookup}
                  disabled={lookupLoading || !form.cui.trim()}
                  title="Cauta firma dupa CUI in ANAF"
                >
                  {lookupLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Introdu CUI-ul si apasa cautare pentru a completa automat datele firmei.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="registrationNumber">Nr. Registrul Comertului</Label>
              <Input
                id="registrationNumber"
                placeholder="J40/1234/2020"
                value={form.registrationNumber}
                onChange={(e) =>
                  updateField("registrationNumber", e.target.value)
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="isVatPayer">Platitor TVA</Label>
              <Select
                value={form.isVatPayer ? "da" : "nu"}
                onValueChange={(val) =>
                  updateField("isVatPayer", val === "da")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="da">Da</SelectItem>
                  <SelectItem value="nu">Nu</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Adresa</Label>
            <Input
              id="address"
              placeholder="Str. Exemplu nr. 1"
              value={form.address}
              onChange={(e) => updateField("address", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">Oras</Label>
              <Input
                id="city"
                placeholder="Bucuresti"
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="county">Judet</Label>
              <Input
                id="county"
                placeholder="Bucuresti"
                value={form.county}
                onChange={(e) => updateField("county", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bankAccount">Cont bancar (IBAN)</Label>
              <Input
                id="bankAccount"
                placeholder="RO49AAAA1B31007593840000"
                value={form.bankAccount}
                onChange={(e) => updateField("bankAccount", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bankName">Banca</Label>
              <Input
                id="bankName"
                placeholder="Banca Transilvania"
                value={form.bankName}
                onChange={(e) => updateField("bankName", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contactPerson">Persoana contact</Label>
              <Input
                id="contactPerson"
                placeholder="Ion Popescu"
                value={form.contactPerson}
                onChange={(e) => updateField("contactPerson", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Email</Label>
              <Input
                id="contactEmail"
                type="email"
                placeholder="contact@firma.ro"
                value={form.contactEmail}
                onChange={(e) => updateField("contactEmail", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactPhone">Telefon</Label>
              <Input
                id="contactPhone"
                placeholder="0721 234 567"
                value={form.contactPhone}
                onChange={(e) => updateField("contactPhone", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notite</Label>
            <Textarea
              id="notes"
              placeholder="Informatii suplimentare..."
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Anuleaza
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? "Se salveaza..."
                : editingClient
                  ? "Salveaza modificarile"
                  : "Adauga firma"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
