"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSelectedClient } from "@/lib/use-selected-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, BarChart3, TrendingUp, TrendingDown } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const MONTHS_RO = [
  "Ian", "Feb", "Mar", "Apr", "Mai", "Iun",
  "Iul", "Aug", "Sep", "Oct", "Noi", "Dec",
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency: "RON",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ProfitContent() {
  const { selectedClientId, selectedClient } = useSelectedClient();
  const [year, setYear] = useState(new Date().getFullYear());
  const data = useQuery(
    api.profit.yearly,
    selectedClientId ? { clientId: selectedClientId, year } : "skip"
  );

  if (!selectedClientId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
            Profit & Pierdere
          </h1>
          <p className="text-muted-foreground">Evolutie lunara si anuala</p>
        </div>
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d4873f]/10 mb-4">
              <BarChart3 className="h-8 w-8 text-[#d4873f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">Selecteaza o firma</h3>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Se incarca...</div>
      </div>
    );
  }

  const chartData = data.months.map((m) => ({
    name: MONTHS_RO[parseInt(m.period.split("-")[1], 10) - 1],
    Venituri: m.income,
    Cheltuieli: m.expense,
    Profit: m.profit,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
            Profit & Pierdere
          </h1>
          <p className="text-muted-foreground">
            {selectedClient?.name} &mdash; Anul {year}
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#e0d3c1] bg-white p-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setYear(year - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="px-3 text-sm font-medium">{year}</span>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setYear(year + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
              <TrendingUp className="h-4 w-4 text-[#2d8b7a]" />
              Venituri totale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#2d8b7a]">
              {formatCurrency(data.totals.income)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
              <TrendingDown className="h-4 w-4 text-[#c0392b]" />
              Cheltuieli totale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#c0392b]">
              {formatCurrency(data.totals.expense)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
              <BarChart3 className="h-4 w-4" />
              Profit net
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                data.totals.profit >= 0 ? "text-[#2d8b7a]" : "text-[#c0392b]"
              }`}
            >
              {formatCurrency(data.totals.profit)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Evolutie lunara</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0d3c1" />
                <XAxis dataKey="name" stroke="#6b3a1f" />
                <YAxis
                  stroke="#6b3a1f"
                  tickFormatter={(v) => formatCurrency(v as number)}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value))}
                  contentStyle={{ borderRadius: 8, borderColor: "#e0d3c1" }}
                />
                <Legend />
                <Bar dataKey="Venituri" fill="#2d8b7a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Cheltuieli" fill="#c0392b" radius={[4, 4, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="Profit"
                  stroke="#d4873f"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detaliu lunar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-2 font-medium">Luna</th>
                  <th className="text-right py-2 font-medium">Venituri</th>
                  <th className="text-right py-2 font-medium">Cheltuieli</th>
                  <th className="text-right py-2 font-medium">Profit</th>
                  <th className="text-right py-2 font-medium">TVA colectat</th>
                  <th className="text-right py-2 font-medium">TVA deductibil</th>
                </tr>
              </thead>
              <tbody>
                {data.months.map((m) => (
                  <tr key={m.period} className="border-b last:border-0">
                    <td className="py-2 font-medium">
                      {MONTHS_RO[parseInt(m.period.split("-")[1], 10) - 1]}
                    </td>
                    <td className="text-right text-[#2d8b7a]">
                      {formatCurrency(m.income)}
                    </td>
                    <td className="text-right text-[#c0392b]">
                      {formatCurrency(m.expense)}
                    </td>
                    <td
                      className={`text-right font-semibold ${
                        m.profit >= 0 ? "text-[#2d8b7a]" : "text-[#c0392b]"
                      }`}
                    >
                      {formatCurrency(m.profit)}
                    </td>
                    <td className="text-right text-muted-foreground">
                      {formatCurrency(m.tvaCollected)}
                    </td>
                    <td className="text-right text-muted-foreground">
                      {formatCurrency(m.tvaDeductible)}
                    </td>
                  </tr>
                ))}
                <tr className="font-bold bg-[#faf7f2]">
                  <td className="py-2">Total {year}</td>
                  <td className="text-right text-[#2d8b7a]">
                    {formatCurrency(data.totals.income)}
                  </td>
                  <td className="text-right text-[#c0392b]">
                    {formatCurrency(data.totals.expense)}
                  </td>
                  <td
                    className={`text-right ${
                      data.totals.profit >= 0 ? "text-[#2d8b7a]" : "text-[#c0392b]"
                    }`}
                  >
                    {formatCurrency(data.totals.profit)}
                  </td>
                  <td className="text-right">
                    {formatCurrency(data.totals.tvaCollected)}
                  </td>
                  <td className="text-right">
                    {formatCurrency(data.totals.tvaDeductible)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
