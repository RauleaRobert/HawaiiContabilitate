"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";
import { create } from "zustand";

interface SelectedClientState {
  selectedClientId: Id<"clients"> | null;
  setSelectedClientId: (id: Id<"clients"> | null) => void;
}

const useSelectedClientStore = create<SelectedClientState>((set) => ({
  selectedClientId: null,
  setSelectedClientId: (id) => set({ selectedClientId: id }),
}));

export function useSelectedClient() {
  const { selectedClientId, setSelectedClientId } = useSelectedClientStore();
  const clients = useQuery(api.clients.list);
  const selectedClient = clients?.find((c) => c._id === selectedClientId) ?? null;

  return {
    selectedClientId,
    selectedClient,
    setSelectedClientId,
  };
}
