"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSelectedClient } from "@/lib/use-selected-client";
import {
  Building2,
  FileText,
  Receipt,
  TrendingUp,
  TrendingDown,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency: "RON",
  }).format(amount);
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  variant = "default",
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  description?: string;
  variant?: "default" | "success" | "warning" | "destructive";
}) {
  const iconColors = {
    default: "text-muted-foreground",
    success: "text-emerald-600",
    warning: "text-amber-600",
    destructive: "text-red-600",
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className={`h-4 w-4 ${iconColors[variant]}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardContent() {
  const { selectedClientId } = useSelectedClient();
  const stats = useQuery(api.dashboard.stats, {
    clientId: selectedClientId ?? undefined,
  });

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">
          Se incarca...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Sumar general al activitatii contabile
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Firme client"
          value={stats.clientCount.toString()}
          icon={Building2}
          description="Firme gestionate"
        />
        <StatCard
          title="Total facturat"
          value={formatCurrency(stats.totalInvoiced)}
          icon={TrendingUp}
          variant="success"
          description="Facturi emise"
        />
        <StatCard
          title="Total cheltuieli"
          value={formatCurrency(stats.totalExpenses)}
          icon={TrendingDown}
          variant="warning"
          description="Cheltuieli inregistrate"
        />
        <StatCard
          title="Facturi neplatite"
          value={stats.unpaidCount.toString()}
          icon={AlertCircle}
          variant={stats.unpaidCount > 0 ? "destructive" : "default"}
          description={
            stats.unpaidCount > 0
              ? `Total: ${formatCurrency(stats.unpaidTotal)}`
              : "Totul e la zi"
          }
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              TVA de plata
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.tvaDePlata)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              TVA colectat din facturi emise
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingDown className="h-4 w-4 text-blue-600" />
              TVA de recuperat
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.tvaDeRecuperat)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              TVA deductibil din achizitii
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4" />
              Sold TVA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                stats.tvaSold > 0 ? "text-red-600" : "text-emerald-600"
              }`}
            >
              {formatCurrency(stats.tvaSold)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.tvaSold > 0 ? "De plata catre ANAF" : "De recuperat de la ANAF"}
            </p>
          </CardContent>
        </Card>
      </div>

      {stats.recentInvoices.length === 0 && stats.recentExpenses.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Receipt className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">Nicio inregistrare inca</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Incepe prin a adauga o firma client din sectiunea &ldquo;Firme&rdquo;
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
