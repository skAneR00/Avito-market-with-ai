import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Divider,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
} from 'antd';
import axios from 'axios';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import type { Category, ItemDetail, ItemUpdateInput } from '../api/items';
import { fetchItem, updateItem } from '../api/items';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { generateDescription, suggestPrice } from '../api/ai';
import { CATEGORY_OPTIONS, PARAM_OPTIONS } from '../utils/itemMeta';

const DESCRIPTION_LIMIT = 1000;

type FormValues = {
  category: Category;
  title: string;
  price: number;
  description?: string;
  params: ItemUpdateInput['params'];
};

function mapItemToFormValues(item: ItemDetail): FormValues {
  return {
    category: item.category,
    title: item.title,
    price: item.price,
    description: item.description ?? '',
    params: item.params ?? {},
  };
}

function mapFormToPayload(values: FormValues): ItemUpdateInput {
  return {
    category: values.category,
    title: values.title,
    description: values.description?.trim() || undefined,
    price: Number(values.price),
    params: sanitizeParams(values.params ?? {}),
  };
}

function sanitizeParams<T extends Record<string, unknown>>(params: T): T {
  const cleaned = Object.entries(params).reduce<Record<string, unknown>>((acc, [key, value]) => {
    if (value === undefined || value === null || value === '') return acc;
    if (typeof value === 'number' && Number.isNaN(value)) return acc;
    acc[key] = value;
    return acc;
  }, {});

  return cleaned as T;
}

type AiState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | ({ status: 'ready' } & T)
  | { status: 'error'; message: string };

export function AdEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const itemId = Number(id);
  const [form] = Form.useForm<FormValues>();
  const queryClient = useQueryClient();
  const [draftRestored, setDraftRestored] = useState(false);
  const draftTimeout = useRef<number | undefined>(undefined);
  const [aiDescription, setAiDescription] = useState<AiState<{ text: string }>>({
    status: 'idle',
  });
  const [aiPrice, setAiPrice] = useState<AiState<{ text: string; price: number }>>({
    status: 'idle',
  });
  const [saveError, setSaveError] = useState<string | null>(null);

  const draftKey = useMemo(() => `ad-draft-${itemId}`, [itemId]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['item', itemId],
    queryFn: ({ signal }) => fetchItem(itemId, signal),
    enabled: Number.isFinite(itemId),
  });

  const mutation = useMutation({
    mutationFn: (payload: ItemUpdateInput) => updateItem(itemId, payload),
    onSuccess: (_data, variables) => {
      const updatedAt = new Date().toISOString();
      queryClient.setQueryData(['item', itemId], (prev: ItemDetail | undefined) => {
        if (!prev) return prev;
        return {
          ...prev,
          ...variables,
          updatedAt,
        };
      });

      queryClient.setQueryData(['items'], (prev: { items: Array<any>; total: number } | undefined) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map(item =>
            item.id === itemId
              ? {
                  ...item,
                  title: variables.title,
                  price: variables.price,
                  category: variables.category,
                }
              : item,
          ),
        };
      });

      queryClient.invalidateQueries({ queryKey: ['item', itemId] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
      localStorage.removeItem(draftKey);
      setSaveError(null);
      navigate(`/ads/${itemId}`);
    },
    onError: error => {
      setSaveError(resolveErrorMessage('Не удалось сохранить изменения', error));
    },
  });

  useEffect(() => {
    if (!data) return;

    form.setFieldsValue(mapItemToFormValues(data));

    const saved = localStorage.getItem(draftKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as FormValues;
        form.setFieldsValue(parsed);
        setDraftRestored(true);
      } catch {
        localStorage.removeItem(draftKey);
      }
    }
  }, [data, draftKey, form]);

  useEffect(() => {
    return () => {
      if (draftTimeout.current) {
        window.clearTimeout(draftTimeout.current);
      }
    };
  }, []);

  const handleValuesChange = (_: unknown, values: FormValues) => {
    if (!Number.isFinite(itemId)) return;

    if (draftTimeout.current) {
      window.clearTimeout(draftTimeout.current);
    }

    draftTimeout.current = window.setTimeout(() => {
      localStorage.setItem(draftKey, JSON.stringify(values));
    }, 300);
  };

  const category = Form.useWatch('category', form);
  const description = Form.useWatch('description', form);
  const previousCategory = useRef<Category | undefined>(undefined);

  useEffect(() => {
    if (!category) return;

    if (previousCategory.current && previousCategory.current !== category) {
      form.setFieldValue('params', {});
    }

    previousCategory.current = category;
  }, [category, form]);

  const handleSubmit = async () => {
    setSaveError(null);
    const values = await form.validateFields();
    mutation.mutate(mapFormToPayload(values));
  };

  const handleGenerateDescription = async () => {
    setAiDescription({ status: 'loading' });
    try {
      const values = form.getFieldsValue(true) as FormValues;
      const response = await generateDescription(mapFormToPayload(values));
      setAiDescription({ status: 'ready', text: response.text });
    } catch (error) {
      setAiDescription({
        status: 'error',
        message: resolveErrorMessage('Не удалось получить ответ AI', error),
      });
    }
  };

  const handleSuggestPrice = async () => {
    setAiPrice({ status: 'loading' });
    try {
      const values = form.getFieldsValue(true) as FormValues;
      const response = await suggestPrice(mapFormToPayload(values));
      setAiPrice({ status: 'ready', text: response.text, price: response.price });
    } catch (error) {
      setAiPrice({
        status: 'error',
        message: resolveErrorMessage('Не удалось получить ответ AI', error),
      });
    }
  };

  if (!Number.isFinite(itemId)) {
    return <ErrorState title="Некорректный идентификатор" description="Проверьте ссылку" />;
  }

  if (isLoading) {
    return <LoadingState label="Загружаем объявление" />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        description={(error as Error)?.message}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="page">
      <div className="edit-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <h1 className="edit-title">Редактирование объявления</h1>
          <Link to={`/ads/${itemId}`}>
            <Button type="link">Вернуться к просмотру</Button>
          </Link>
        </div>

        {draftRestored && (
          <Alert
            message="Черновик восстановлен"
            description="Мы восстановили ваши несохранённые изменения из localStorage."
            type="info"
            showIcon
          />
        )}
        {saveError && (
          <Alert
            message="Ошибка сохранения"
            description={saveError}
            type="error"
            showIcon
          />
        )}

        <Form
          layout="vertical"
          form={form}
          onValuesChange={handleValuesChange}
          initialValues={mapItemToFormValues(data)}
        >
          <Form.Item
            label="Категория"
            name="category"
            rules={[{ required: true, message: 'Укажите категорию' }]}
          >
            <Select options={CATEGORY_OPTIONS} />
          </Form.Item>

          <Form.Item
            label="Название"
            name="title"
            rules={[{ required: true, message: 'Введите название' }]}
          >
            <Input placeholder="Например, MacBook Pro 16" />
          </Form.Item>

          <Form.Item
            label="Цена"
            name="price"
            rules={[{ required: true, message: 'Введите цену' }]}
          >
            <InputNumber
              min={0}
              style={{ width: '100%' }}
              formatter={value => `${value ?? ''} ₽`}
              parser={(value) => Number(value?.replace(/[^\d]/g, '') || 0) as 0}
            />
          </Form.Item>

          <Space direction="vertical" size={8}>
            <Button onClick={handleSuggestPrice} loading={aiPrice.status === 'loading'}>
              Узнать рыночную цену
            </Button>
            {aiPrice.status === 'ready' && (
              <div className="ai-card">
                <div style={{ fontWeight: 600 }}>Ответ AI</div>
                <div>{aiPrice.text}</div>
                <div className="ai-card-actions">
                  <Button
                    type="primary"
                    onClick={() => {
                      form.setFieldValue('price', aiPrice.price);
                      setAiPrice({ status: 'idle' });
                    }}
                  >
                    Применить
                  </Button>
                  <Button onClick={() => setAiPrice({ status: 'idle' })}>Закрыть</Button>
                </div>
                <div className="ai-note">Ответ от GigaChat. Проверьте перед применением.</div>
              </div>
            )}
            {aiPrice.status === 'error' && (
              <Alert type="error" message={aiPrice.message} showIcon />
            )}
          </Space>

          <Divider />

          <h3 style={{ marginTop: 0 }}>Характеристики</h3>
          {category === 'electronics' && (
            <>
              <Form.Item label="Тип" name={['params', 'type']}>
                <Select options={PARAM_OPTIONS.electronics.type as any} />
              </Form.Item>
              <Form.Item label="Бренд" name={['params', 'brand']}>
                <Input />
              </Form.Item>
              <Form.Item label="Модель" name={['params', 'model']}>
                <Input />
              </Form.Item>
              <Form.Item label="Цвет" name={['params', 'color']}>
                <Input />
              </Form.Item>
              <Form.Item label="Состояние" name={['params', 'condition']}>
                <Select options={PARAM_OPTIONS.electronics.condition as any} />
              </Form.Item>
            </>
          )}

          {category === 'auto' && (
            <>
              <Form.Item label="Марка" name={['params', 'brand']}>
                <Input />
              </Form.Item>
              <Form.Item label="Модель" name={['params', 'model']}>
                <Input />
              </Form.Item>
              <Form.Item label="Год выпуска" name={['params', 'yearOfManufacture']}>
                <InputNumber min={1900} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item label="Трансмиссия" name={['params', 'transmission']}>
                <Select options={PARAM_OPTIONS.auto.transmission as any} />
              </Form.Item>
              <Form.Item label="Пробег, км" name={['params', 'mileage']}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item label="Мощность, л.с." name={['params', 'enginePower']}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </>
          )}

          {category === 'real_estate' && (
            <>
              <Form.Item label="Тип" name={['params', 'type']}>
                <Select options={PARAM_OPTIONS.real_estate.type as any} />
              </Form.Item>
              <Form.Item label="Адрес" name={['params', 'address']}>
                <Input />
              </Form.Item>
              <Form.Item label="Площадь, м²" name={['params', 'area']}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item label="Этаж" name={['params', 'floor']}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </>
          )}

          <Divider />

          <Form.Item label="Описание" name="description">
            <Input.TextArea
              rows={4}
              maxLength={DESCRIPTION_LIMIT}
              showCount
              placeholder="Расскажите о товаре подробнее"
            />
          </Form.Item>

          <Space direction="vertical" size={8}>
            <Button onClick={handleGenerateDescription} loading={aiDescription.status === 'loading'}>
              {description?.length ? 'Улучшить описание' : 'Придумать описание'}
            </Button>
            {aiDescription.status === 'ready' && (
              <div className="ai-card">
                <div style={{ fontWeight: 600 }}>Ответ AI</div>
                <div>{aiDescription.text}</div>
                <div className="ai-card-actions">
                  <Button
                    type="primary"
                    onClick={() => {
                      form.setFieldValue('description', aiDescription.text);
                      setAiDescription({ status: 'idle' });
                    }}
                  >
                    Применить
                  </Button>
                  <Button onClick={() => setAiDescription({ status: 'idle' })}>Закрыть</Button>
                </div>
                <div className="ai-note">Ответ от GigaChat. Проверьте перед применением.</div>
              </div>
            )}
            {aiDescription.status === 'error' && (
              <Alert type="error" message={aiDescription.message} showIcon />
            )}
          </Space>

          <Divider />

          <div className="form-actions">
            <Button
              type="primary"
              onClick={handleSubmit}
              loading={mutation.isPending}
            >
              Сохранить
            </Button>
            <Button onClick={() => navigate(`/ads/${itemId}`)}>Отменить</Button>
          </div>
        </Form>
      </div>
    </div>
  );
}

function resolveErrorMessage(fallback: string, error?: unknown) {
  if (!error) return fallback;
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: string; message?: string } | undefined;
    return data?.error || data?.message || error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message || fallback;
  }
  return fallback;
}
