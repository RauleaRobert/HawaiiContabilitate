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
  PiggyBank,
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentPeriod, formatPeriod } from "@/components/ui/month-picker";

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
  const iconBg = {
    default: "bg-[#f0e8dc] text-[#8b5a3c]",
    success: "bg-emerald-50 text-[#2d8b7a]",
    warning: "bg-amber-50 text-[#d4873f]",
    destructive: "bg-red-50 text-[#c0392b]",
  };

  return (
    <Card className="relative overflow-hidden border-[#e0d3c1]/70 hover:shadow-md hover:shadow-[#d4873f]/5 transition-shadow duration-300">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconBg[variant]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#d4873f]/20 to-transparent" />
    </Card>
  );
}

export function DashboardContent() {
  const { selectedClientId } = useSelectedClient();
  const stats = useQuery(api.dashboard.stats, {
    clientId: selectedClientId ?? undefined,
  });
  const year = new Date().getFullYear();
  const period = getCurrentPeriod();
  const profit = useQuery(
    api.profit.yearly,
    selectedClientId ? { clientId: selectedClientId, year } : "skip"
  );
  const monthRow = profit?.months.find((m) => m.period === period);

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
        <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
          Dashboard
        </h1>
        <p className="text-muted-foreground">
          Sumar general al activitatii contabile — Aloha Woodcraft Sibiu
        </p>
      </div>

      {selectedClientId && profit && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link href="/reports/profit" className="block">
            <StatCard
              title={`Profit ${formatPeriod(period)}`}
              value={formatCurrency(monthRow?.profit ?? 0)}
              icon={PiggyBank}
              variant={monthRow && monthRow.profit < 0 ? "destructive" : "success"}
              description={`Venituri ${formatCurrency(monthRow?.income ?? 0)} · Cheltuieli ${formatCurrency(monthRow?.expense ?? 0)}`}
            />
          </Link>
          <Link href="/reports/profit" className="block">
            <StatCard
              title={`Profit ${year} (YTD)`}
              value={formatCurrency(profit.totals.profit)}
              icon={PiggyBank}
              variant={profit.totals.profit < 0 ? "destructive" : "success"}
              description={`Venituri ${formatCurrency(profit.totals.income)}`}
            />
          </Link>
          <StatCard
            title="Cheltuieli totale"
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
      )}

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
        <Card className="border-[#e0d3c1]/70 relative overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#d4873f]/10">
                <TrendingUp className="h-3.5 w-3.5 text-[#d4873f]" />
              </div>
              TVA de plata
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">
              {formatCurrency(stats.tvaDePlata)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              TVA colectat din facturi emise
            </p>
          </CardContent>
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#d4873f]/5 rounded-bl-full" />
        </Card>

        <Card className="border-[#e0d3c1]/70 relative overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2d8b7a]/10">
                <TrendingDown className="h-3.5 w-3.5 text-[#2d8b7a]" />
              </div>
              TVA de recuperat
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">
              {formatCurrency(stats.tvaDeRecuperat)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              TVA deductibil din achizitii
            </p>
          </CardContent>
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#2d8b7a]/5 rounded-bl-full" />
        </Card>

        <Card className="border-[#e0d3c1]/70 relative overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#6b3a1f]/10">
                <FileText className="h-3.5 w-3.5 text-[#6b3a1f]" />
              </div>
              Sold TVA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold tracking-tight ${
                stats.tvaSold > 0 ? "text-[#c0392b]" : "text-[#2d8b7a]"
              }`}
            >
              {formatCurrency(stats.tvaSold)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.tvaSold > 0 ? "De plata catre ANAF" : "De recuperat de la ANAF"}
            </p>
          </CardContent>
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#6b3a1f]/5 rounded-bl-full" />
        </Card>
      </div>

      {stats.recentInvoices.length === 0 && stats.recentExpenses.length === 0 && (
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d4873f]/10 mb-4">
              <Receipt className="h-8 w-8 text-[#d4873f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">Nicio inregistrare inca</h3>
            <p className="text-sm text-muted-foreground mt-2 text-center max-w-sm">
              Incepe prin a adauga o firma client din sectiunea &ldquo;Firme&rdquo; pentru a gestiona contabilitatea
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
