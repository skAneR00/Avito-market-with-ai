import { apiClient } from './client';
import type { ItemUpdateInput } from './items';

export type DescriptionResponse = {
  text: string;
};

export type PriceResponse = {
  price: number;
  text: string;
};

export async function generateDescription(payload: ItemUpdateInput) {
  const { data } = await apiClient.post<DescriptionResponse>('/ai/description', payload);
  return data;
}

export async function suggestPrice(payload: ItemUpdateInput) {
  const { data } = await apiClient.post<PriceResponse>('/ai/price', payload);
  return data;
}
