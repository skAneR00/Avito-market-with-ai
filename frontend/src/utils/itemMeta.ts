import type { Category, ItemDetail } from '../api/items';

export const CATEGORY_LABELS: Record<Category, string> = {
  auto: 'Авто',
  electronics: 'Электроника',
  real_estate: 'Недвижимость',
};

export const CATEGORY_OPTIONS = [
  { value: 'electronics', label: 'Электроника' },
  { value: 'auto', label: 'Авто' },
  { value: 'real_estate', label: 'Недвижимость' },
];

export const SORT_OPTIONS = [
  {
    value: 'createdAt_desc',
    label: 'По новизне (сначала новые)',
    sortColumn: 'createdAt' as const,
    sortDirection: 'desc' as const,
  },
  {
    value: 'createdAt_asc',
    label: 'По новизне (сначала старые)',
    sortColumn: 'createdAt' as const,
    sortDirection: 'asc' as const,
  },
  {
    value: 'title_asc',
    label: 'По названию (А-Я)',
    sortColumn: 'title' as const,
    sortDirection: 'asc' as const,
  },
  {
    value: 'title_desc',
    label: 'По названию (Я-А)',
    sortColumn: 'title' as const,
    sortDirection: 'desc' as const,
  },
];

export const PARAM_LABELS = {
  auto: {
    brand: 'Марка',
    model: 'Модель',
    yearOfManufacture: 'Год выпуска',
    transmission: 'Трансмиссия',
    mileage: 'Пробег, км',
    enginePower: 'Мощность, л.с.',
  },
  real_estate: {
    type: 'Тип',
    address: 'Адрес',
    area: 'Площадь, м²',
    floor: 'Этаж',
  },
  electronics: {
    type: 'Тип',
    brand: 'Бренд',
    model: 'Модель',
    condition: 'Состояние',
    color: 'Цвет',
  },
} as const;

export const PARAM_OPTIONS = {
  auto: {
    transmission: [
      { value: 'automatic', label: 'Автомат' },
      { value: 'manual', label: 'Механика' },
    ],
  },
  real_estate: {
    type: [
      { value: 'flat', label: 'Квартира' },
      { value: 'house', label: 'Дом' },
      { value: 'room', label: 'Комната' },
    ],
  },
  electronics: {
    type: [
      { value: 'phone', label: 'Смартфон' },
      { value: 'laptop', label: 'Ноутбук' },
      { value: 'misc', label: 'Другое' },
    ],
    condition: [
      { value: 'new', label: 'Новое' },
      { value: 'used', label: 'Б/у' },
    ],
  },
} as const;

export function getMissingFields(item: ItemDetail) {
  const missing: string[] = [];

  if (!item.description || item.description.trim().length === 0) {
    missing.push('Описание');
  }

  const params = item.params ?? {};
  const labels = PARAM_LABELS[item.category];

  Object.entries(labels).forEach(([key, label]) => {
    const value = (params as Record<string, unknown>)[key];
    if (value === undefined || value === null || value === '') {
      missing.push(label);
    }
  });

  return missing;
}

export function getCharacteristics(item: ItemDetail) {
  const labels = PARAM_LABELS[item.category];
  const params = item.params ?? {};

  return Object.entries(labels)
    .map(([key, label]) => ({
      label,
      value: formatParamValue(
        item.category,
        key,
        (params as Record<string, unknown>)[key],
      ),
    }))
    .filter(entry => entry.value !== undefined && entry.value !== null && entry.value !== '');
}

export function mapCategoryToLabel(category: Category) {
  return CATEGORY_LABELS[category];
}

function formatParamValue(category: Category, key: string, value: unknown) {
  if (value === undefined || value === null || value === '') return value;

  const options = (PARAM_OPTIONS as unknown as Record<string, Record<string, { value: string; label: string }[]>>)[
    category
  ]?.[key];

  if (options) {
    const found = options.find(option => option.value === value);
    if (found) return found.label;
  }

  return value;
}
