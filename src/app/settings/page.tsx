import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings } from "lucide-react";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Setari</h1>
          <p className="text-muted-foreground">
            Configureaza aplicatia
          </p>
        </div>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Settings className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">In curand</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Setarile aplicatiei vor fi disponibile in versiunea urmatoare
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
