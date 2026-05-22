import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings } from "lucide-react";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">Setari</h1>
          <p className="text-muted-foreground">
            Configureaza aplicatia
          </p>
        </div>
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d4873f]/10 mb-4">
              <Settings className="h-8 w-8 text-[#d4873f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">In curand</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Setarile aplicatiei vor fi disponibile in versiunea urmatoare
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
