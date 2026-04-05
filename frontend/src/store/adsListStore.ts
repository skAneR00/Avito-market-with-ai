import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Category } from '../api/items';
import { SORT_OPTIONS } from '../utils/itemMeta';

export type LayoutMode = 'grid' | 'list';

type AdsListState = {
  layout: LayoutMode;
  search: string;
  categories: Category[];
  needsRevision: boolean;
  sort: string;
  page: number;
  setLayout: (layout: LayoutMode) => void;
  setSearch: (search: string) => void;
  setCategories: (categories: Category[]) => void;
  setNeedsRevision: (value: boolean) => void;
  setSort: (sort: string) => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
};

const DEFAULT_SORT = SORT_OPTIONS[0]?.value ?? 'createdAt_desc';

export const useAdsListStore = create<AdsListState>()(
  persist(
    set => ({
      layout: 'grid',
      search: '',
      categories: [],
      needsRevision: false,
      sort: DEFAULT_SORT,
      page: 1,
      setLayout: layout => set({ layout }),
      setSearch: search => set({ search }),
      setCategories: categories => set({ categories, page: 1 }),
      setNeedsRevision: needsRevision => set({ needsRevision, page: 1 }),
      setSort: sort => set({ sort, page: 1 }),
      setPage: page => set({ page }),
      resetFilters: () =>
        set({
          search: '',
          categories: [],
          needsRevision: false,
          sort: DEFAULT_SORT,
          page: 1,
        }),
    }),
    {
      name: 'ads-list-store',
      partialize: state => ({
        layout: state.layout,
        sort: state.sort,
      }),
    },
  ),
);
