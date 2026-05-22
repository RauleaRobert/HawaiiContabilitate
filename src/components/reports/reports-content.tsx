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
          <h1 className="text-2xl font-bold tracking-tight">Rapoarte</h1>
          <p className="text-muted-foreground">
            Rapoarte financiare si TVA
          </p>
        </div>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">Selecteaza o firma</h3>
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
        <h1 className="text-2xl font-bold tracking-tight">Rapoarte</h1>
        <p className="text-muted-foreground">
          {selectedClient?.name} &mdash; Rapoarte financiare
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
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
              <TrendingDown className="h-4 w-4 text-blue-600" />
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
                    stats.tvaSold > 0 ? "text-red-600" : "text-emerald-600"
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
              <span className="font-medium text-emerald-600">
                {formatCurrency(stats.totalInvoiced - stats.tvaDePlata)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cheltuieli totale:</span>
              <span className="font-medium text-red-600">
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
                  <span className={profit >= 0 ? "text-emerald-600" : "text-red-600"}>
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
