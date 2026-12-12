import { create } from 'zustand';
import { database } from '../core/database';
import { parseActions, serializeActions, type DrawAction } from '../features/atelier';

export interface Artwork {
  id: string;
  templateId: string;
  actions: DrawAction[];
  createdAt: number;
  updatedAt: number;
}

/** Oldest paintings make room once the gallery is full, keeping storage bounded. */
export const MAX_GALLERY_ARTWORKS = 48;

interface AtelierState {
  loaded: boolean;
  artworks: Artwork[];
  loadArtworks: () => Promise<void>;
  /** Creates or updates a painting; returns its id. */
  saveArtwork: (input: { id?: string; templateId: string; actions: DrawAction[] }) => Promise<string>;
  deleteArtwork: (id: string) => Promise<void>;
}

function newArtworkId(): string {
  return `art_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export const useAtelierStore = create<AtelierState>((set, get) => ({
  loaded: false,
  artworks: [],

  loadArtworks: async () => {
    await database.init();
    const stored = await database.listArtworks();
    set({
      loaded: true,
      artworks: stored.map((a) => ({
        id: a.id,
        templateId: a.templateId,
        actions: parseActions(a.data),
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      })),
    });
  },

  saveArtwork: async ({ id, templateId, actions }) => {
    if (!get().loaded) await get().loadArtworks();
    const now = Date.now();
    const existing = id ? get().artworks.find((a) => a.id === id) : undefined;
    const artwork: Artwork = {
      id: existing?.id ?? id ?? newArtworkId(),
      templateId,
      actions: [...actions],
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const next = [artwork, ...get().artworks.filter((a) => a.id !== artwork.id)];
    const kept = next.slice(0, MAX_GALLERY_ARTWORKS);
    const dropped = next.slice(MAX_GALLERY_ARTWORKS);
    set({ artworks: kept });

    await database.saveArtwork({
      id: artwork.id,
      templateId: artwork.templateId,
      data: serializeActions(artwork.actions),
      createdAt: artwork.createdAt,
      updatedAt: artwork.updatedAt,
    });
    for (const old of dropped) await database.deleteArtwork(old.id);
    return artwork.id;
  },

  deleteArtwork: async (id) => {
    set({ artworks: get().artworks.filter((a) => a.id !== id) });
    await database.deleteArtwork(id);
  },
}));
