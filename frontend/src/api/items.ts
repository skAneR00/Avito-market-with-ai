import { apiClient } from './client';

export type Category = 'auto' | 'real_estate' | 'electronics';

export type AutoParams = {
  brand?: string;
  model?: string;
  yearOfManufacture?: number;
  transmission?: 'automatic' | 'manual';
  mileage?: number;
  enginePower?: number;
};

export type RealEstateParams = {
  type?: 'flat' | 'house' | 'room';
  address?: string;
  area?: number;
  floor?: number;
};

export type ElectronicsParams = {
  type?: 'phone' | 'laptop' | 'misc';
  brand?: string;
  model?: string;
  condition?: 'new' | 'used';
  color?: string;
};

export type ItemSummary = {
  id: number;
  category: Category;
  title: string;
  price: number;
  createdAt: string;
  needsRevision: boolean;
};

export type ItemDetail = {
  id: number;
  category: Category;
  title: string;
  description?: string;
  price: number;
  createdAt: string;
  updatedAt: string;
  params: AutoParams | RealEstateParams | ElectronicsParams;
  needsRevision: boolean;
};

export type ItemsResponse = {
  items: ItemSummary[];
  total: number;
};

export type ItemsQuery = {
  q?: string;
  limit?: number;
  skip?: number;
  needsRevision?: boolean;
  categories?: string;
  sortColumn?: 'title' | 'createdAt';
  sortDirection?: 'asc' | 'desc';
};

export type ItemUpdateInput = {
  category: Category;
  title: string;
  description?: string;
  price: number;
  params: AutoParams | RealEstateParams | ElectronicsParams;
};

export async function fetchItems(query: ItemsQuery, signal?: AbortSignal) {
  const { data } = await apiClient.get<ItemsResponse>('/items', {
    params: query,
    signal,
  });
  return data;
}

export async function fetchItem(id: number, signal?: AbortSignal) {
  const { data } = await apiClient.get<ItemDetail>(`/items/${id}`, { signal });
  return data;
}

export async function updateItem(id: number, payload: ItemUpdateInput) {
  const { data } = await apiClient.put<{ success: boolean }>(`/items/${id}`, payload);
  return data;
}
