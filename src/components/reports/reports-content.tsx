"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSelectedClient } from "@/lib/use-selected-client";
import {
  BarChart3,
  FileText,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency: "RON",
  }).format(amount);
}

export function ReportsContent() {
  const { selectedClientId, selectedClient } = useSelectedClient();
  const stats = useQuery(api.dashboard.stats, {
    clientId: selectedClientId ?? undefined,
  });

  if (!selectedClientId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">Rapoarte</h1>
          <p className="text-muted-foreground">
            Rapoarte financiare si TVA
          </p>
        </div>
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d4873f]/10 mb-4">
              <BarChart3 className="h-8 w-8 text-[#d4873f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">Selecteaza o firma</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Alege o firma din meniul din partea de sus pentru a genera rapoarte
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Se incarca...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">Rapoarte</h1>
        <p className="text-muted-foreground">
          {selectedClient?.name} &mdash; Rapoarte financiare
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-[#d4873f]" />
              Jurnal TVA Vanzari
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Baza impozabila:</span>
                <span className="font-medium">
                  {formatCurrency(stats.totalInvoiced - stats.tvaDePlata)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">TVA colectat:</span>
                <span className="font-medium">
                  {formatCurrency(stats.tvaDePlata)}
                </span>
              </div>
              <div className="flex justify-between text-sm border-t pt-2 font-bold">
                <span>Total facturi emise:</span>
                <span>{formatCurrency(stats.totalInvoiced)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingDown className="h-4 w-4 text-[#2d8b7a]" />
              Jurnal TVA Cumparari
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Baza impozabila:</span>
                <span className="font-medium">
                  {formatCurrency(
                    stats.totalReceived + stats.totalExpenses - stats.tvaDeRecuperat
                  )}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">TVA deductibil:</span>
                <span className="font-medium">
                  {formatCurrency(stats.tvaDeRecuperat)}
                </span>
              </div>
              <div className="flex justify-between text-sm border-t pt-2 font-bold">
                <span>Total achizitii:</span>
                <span>
                  {formatCurrency(stats.totalReceived + stats.totalExpenses)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4" />
              Decont TVA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">TVA colectat:</span>
                <span className="font-medium">
                  {formatCurrency(stats.tvaDePlata)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">TVA deductibil:</span>
                <span className="font-medium">
                  {formatCurrency(stats.tvaDeRecuperat)}
                </span>
              </div>
              <div className="flex justify-between text-sm border-t pt-2 font-bold">
                <span>{stats.tvaSold > 0 ? "TVA de plata:" : "TVA de recuperat:"}</span>
                <span
                  className={
                    stats.tvaSold > 0 ? "text-[#c0392b]" : "text-[#2d8b7a]"
                  }
                >
                  {formatCurrency(Math.abs(stats.tvaSold))}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4" />
            Profit & Pierdere (Sumar)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-w-md space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Venituri (facturi emise):</span>
              <span className="font-medium text-[#2d8b7a]">
                {formatCurrency(stats.totalInvoiced - stats.tvaDePlata)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cheltuieli totale:</span>
              <span className="font-medium text-[#c0392b]">
                {formatCurrency(stats.totalExpenses - stats.tvaDeRecuperat + (stats.totalReceived - stats.tvaDeRecuperat))}
              </span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2 font-bold text-base">
              <span>Profit / Pierdere:</span>
              {(() => {
                const revenue = stats.totalInvoiced - stats.tvaDePlata;
                const cost = stats.totalExpenses + stats.totalReceived - stats.tvaDeRecuperat;
                const profit = revenue - cost;
                return (
                  <span className={profit >= 0 ? "text-[#2d8b7a]" : "text-[#c0392b]"}>
                    {formatCurrency(profit)}
                  </span>
                );
              })()}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
