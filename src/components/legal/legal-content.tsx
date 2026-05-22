"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Scale, ExternalLink } from "lucide-react";

export function LegalContent() {
  const items = useQuery(api.legal.list, { limit: 50 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[var(--font-heading)] text-3xl tracking-tight text-[#2d1b0e]">
          ANAF & Legislatie
        </h1>
        <p className="text-muted-foreground">
          Noutati legislative si recomandari pentru afacerea ta
        </p>
      </div>

      {!items ? (
        <p className="text-muted-foreground text-sm">Se incarca...</p>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-[#d4873f]/30 bg-gradient-to-br from-[#faf7f2] to-[#f5ebe0]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#6b3a1f]/10 mb-4">
              <Scale className="h-8 w-8 text-[#6b3a1f]" />
            </div>
            <h3 className="font-[var(--font-heading)] text-xl">Nicio noutate inca</h3>
            <p className="text-sm text-muted-foreground mt-1 text-center max-w-md">
              Procesul automat ruleaza zilnic la 05:00 si extrage anunturi de pe
              ANAF si Monitorul Oficial. Dupa prima rulare vei vedea elementele
              relevante aici.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item._id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-base font-semibold">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline inline-flex items-center gap-1.5"
                    >
                      {item.title}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </CardTitle>
                  <Badge variant="secondary" className="shrink-0">
                    {item.source}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {item.publishedAt}
                </p>
              </CardHeader>
              <CardContent>
                {item.summary && <p className="text-sm">{item.summary}</p>}
                {!item.summary && item.rawContent && (
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {item.rawContent.replace(/<[^>]+>/g, "")}
                  </p>
                )}
                {item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {item.tags.map((t: string) => (
                      <Badge key={t} variant="outline" className="text-xs">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
