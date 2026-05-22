"use client";

import { Building2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useSelectedClient } from "@/lib/use-selected-client";

export function Header() {
  const clients = useQuery(api.clients.list);
  const { selectedClient, setSelectedClientId } = useSelectedClient();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/80 px-6 backdrop-blur-md">
      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2 border-[#e0d3c1] hover:border-[#d4873f]/50 hover:bg-[#d4873f]/5 transition-colors">
              <Building2 className="h-4 w-4 text-[#d4873f]" />
              <span className="max-w-[200px] truncate">
                {selectedClient ? selectedClient.name : "Toate firmele"}
              </span>
              <ChevronDown className="h-3 w-3 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs uppercase tracking-wider text-muted-foreground">
                Selecteaza firma
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setSelectedClientId(null)}>
                <Building2 className="mr-2 h-4 w-4 text-[#d4873f]" />
                Toate firmele
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {clients?.map((client) => (
                <DropdownMenuItem
                  key={client._id}
                  onClick={() => setSelectedClientId(client._id)}
                >
                  <Building2 className="mr-2 h-4 w-4 text-[#8b5a3c]" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{client.name}</span>
                    <span className="text-xs text-muted-foreground">
                      CUI: {client.cui}
                    </span>
                  </div>
                </DropdownMenuItem>
              ))}
              {clients?.length === 0 && (
                <DropdownMenuItem disabled>
                  Nicio firma adaugata
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
