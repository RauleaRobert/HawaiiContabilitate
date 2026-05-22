"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useSelectedClient } from "@/lib/use-selected-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, Upload, FileText, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

const STATUS_LABEL: Record<
  string,
  { label: string; cls: string; icon: React.ElementType }
> = {
  pending: { label: "In asteptare", cls: "bg-amber-50 text-amber-800", icon: Loader2 },
  processing: { label: "Procesare", cls: "bg-blue-50 text-blue-800", icon: Loader2 },
  review: { label: "De verificat", cls: "bg-violet-50 text-violet-800", icon: AlertCircle },
  posted: { label: "Inregistrat", cls: "bg-emerald-50 text-emerald-800", icon: CheckCircle2 },
  error: { label: "Eroare", cls: "bg-red-50 text-red-800", icon: AlertCircle },
};

export function DocumentsContent() {
  const { selectedClientId, selectedClient } = useSelectedClient();
  const generateUrl = useMutation(api.documents.generateUploadUrl);
  const register = useMutation(api.documents.register);
  const postAsExpense = useMutation(api.documents.postAsExpense);
  const documents = useQuery(
    api.documents.listByClient,
    selectedClientId ? { clientId: selectedClientId } : "skip"
  );
  const [uploading, setUploading] = useState(false);

  if (!selectedClientId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
            Documente
          </h1>
          <p className="text-muted-foreground">
            Captureaza bonuri si facturi cu telefonul
          </p>
        </div>
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d4873f]/10 mb-4">
              <FileText className="h-8 w-8 text-[#d4873f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">Selecteaza o firma</h3>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !selectedClientId) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const url = await generateUrl();
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        });
        if (!res.ok) throw new Error("Upload failed");
        const { storageId } = await res.json();
        await register({
          clientId: selectedClientId,
          storageId: storageId as Id<"_storage">,
          kind: "receipt",
          source: "camera",
          fileName: file.name,
          contentType: file.type,
        });
      }
      toast.success(`${files.length} document(e) incarcat(e). OCR in curs...`);
    } catch (e) {
      toast.error("Eroare la incarcare");
    } finally {
      setUploading(false);
    }
  };

  const handlePost = async (id: Id<"documents">) => {
    try {
      await postAsExpense({ documentId: id });
      toast.success("Cheltuiala creata din document");
    } catch {
      toast.error("Eroare la inregistrare");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
          Documente
        </h1>
        <p className="text-muted-foreground">
          {selectedClient?.name} &mdash; bonuri si facturi cu OCR
        </p>
      </div>

      <Card>
        <CardContent className="py-8">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-[#d4873f]/40 bg-[#faf7f2] py-10 cursor-pointer hover:bg-[#f5ebe0] transition">
              <Camera className="h-10 w-10 text-[#d4873f]" />
              <div className="text-center">
                <p className="font-medium">Fa o poza cu telefonul</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Bonul / factura va fi citita automat
                </p>
              </div>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </label>
            <label className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-[#2d8b7a]/40 bg-[#faf7f2] py-10 cursor-pointer hover:bg-[#f5ebe0] transition">
              <Upload className="h-10 w-10 text-[#2d8b7a]" />
              <div className="text-center">
                <p className="font-medium">Incarca un fisier</p>
                <p className="text-xs text-muted-foreground mt-1">
                  PDF, PNG, JPG (poti selecta mai multe)
                </p>
              </div>
              <input
                type="file"
                accept="image/*,application/pdf"
                multiple
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </label>
          </div>
          {uploading && (
            <p className="text-sm text-muted-foreground mt-4 flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Se incarca...
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Istoric documente</CardTitle>
        </CardHeader>
        <CardContent>
          {!documents ? (
            <p className="text-muted-foreground text-sm">Se incarca...</p>
          ) : documents.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Niciun document incarcat inca.
            </p>
          ) : (
            <div className="space-y-2">
              {documents.map((d) => {
                const meta = STATUS_LABEL[d.status] ?? STATUS_LABEL.pending;
                const Icon = meta.icon;
                return (
                  <div
                    key={d._id}
                    className="flex items-center gap-3 rounded-lg border border-[#e0d3c1] bg-white p-3"
                  >
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {d.fileName ?? d.kind}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {d.extracted?.vendor ?? d.errorMessage ?? "—"}
                        {d.extracted?.total
                          ? ` · ${new Intl.NumberFormat("ro-RO", {
                              style: "currency",
                              currency: "RON",
                            }).format(d.extracted.total)}`
                          : ""}
                      </p>
                    </div>
                    <Badge className={meta.cls + " gap-1"}>
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </Badge>
                    {d.status === "review" && (
                      <Button size="sm" onClick={() => handlePost(d._id)}>
                        Inregistreaza
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
