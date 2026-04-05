import { randomUUID } from 'crypto';
import { Agent } from 'undici';

import type { ItemUpdateIn } from './types.ts';

const AUTH_URL = 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth';
const API_BASE_URL =
  process.env.GIGACHAT_BASE_URL ?? 'https://gigachat.devices.sberbank.ru/api/v1';
const AUTH_KEY = process.env.GIGACHAT_AUTH_KEY;
const SCOPE = process.env.GIGACHAT_SCOPE ?? 'GIGACHAT_API_PERS';

const DEFAULT_MODEL = process.env.GIGACHAT_MODEL ?? 'GigaChat';
const IS_INSECURE = process.env.GIGACHAT_INSECURE === 'true';

const insecureAgent = IS_INSECURE
  ? new Agent({ connect: { rejectUnauthorized: false } })
  : undefined;

if (IS_INSECURE) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

async function safeFetch(input: string, init: RequestInit) {
  try {
    return await fetch(input, {
      ...init,
      dispatcher: insecureAgent,
    } as RequestInit & { dispatcher?: Agent });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'fetch failed';
    const cause =
      error && typeof error === 'object' && 'cause' in error
        ? (error as { cause?: Error }).cause?.message
        : undefined;
    throw new Error(cause ? `${message}: ${cause}` : message);
  }
}

let tokenCache: { token: string; expiresAt: number } | null = null;

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

type TokenResponse = {
  access_token: string;
  expires_at?: number | string;
  expires_in?: number;
};

type ChatCompletionResponse = {
  choices?: Array<{ message?: { content?: string } }>; // minimal
};

function resolveExpiry(payload: TokenResponse) {
  if (payload.expires_at) {
    const raw = Number(payload.expires_at);
    if (Number.isFinite(raw)) {
      return raw > 1e12 ? raw : raw * 1000;
    }
  }

  const expiresIn = payload.expires_in ?? 1800;
  return Date.now() + expiresIn * 1000;
}

async function getAccessToken() {
  if (!AUTH_KEY) {
    throw new Error('GIGACHAT_AUTH_KEY is not set');
  }

  if (tokenCache && Date.now() < tokenCache.expiresAt - 60_000) {
    return tokenCache.token;
  }

  const body = new URLSearchParams({ scope: SCOPE });

  const response = await safeFetch(AUTH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      RqUID: randomUUID(),
      Authorization: `Basic ${AUTH_KEY}`,
    },
    body,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Token request failed: ${response.status} ${text}`);
  }

  const payload = (await response.json()) as TokenResponse;

  if (!payload.access_token) {
    throw new Error('Token response is missing access_token');
  }

  tokenCache = {
    token: payload.access_token,
    expiresAt: resolveExpiry(payload),
  };

  return tokenCache.token;
}

export async function chatCompletion(messages: ChatMessage[]) {
  const token = await getAccessToken();

  const response = await safeFetch(`${API_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      messages,
      temperature: 0.4,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GigaChat request failed: ${response.status} ${text}`);
  }

  const payload = (await response.json()) as ChatCompletionResponse;
  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('GigaChat response has no content');
  }

  return content;
}

function stringifyParams(params: Record<string, unknown>) {
  const entries = Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '');
  if (!entries.length) return 'Нет данных.';
  return entries.map(([key, value]) => `${key}: ${value}`).join(', ');
}

export async function generateDescription(item: ItemUpdateIn) {
  const system: ChatMessage = {
    role: 'system',
    content:
      'Ты помощник продавца Авито. Улучши описание объявления: 3-5 предложений, без выдуманных характеристик, деловой и дружелюбный тон.',
  };

  const user: ChatMessage = {
    role: 'user',
    content: `Сформируй улучшенное описание объявления.\n\nНазвание: ${item.title}\nКатегория: ${item.category}\nЦена: ${item.price}\nОписание: ${item.description ?? 'Нет'}\nХарактеристики: ${stringifyParams(item.params ?? {})}`,
  };

  const content = await chatCompletion([system, user]);
  return { text: content.trim() };
}

function extractJson(text: string) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

function extractFirstNumber(text: string) {
  const match = text.replace(/\s/g, '').match(/(\d{3,})/);
  if (!match) return null;
  return Number(match[1]);
}

export async function suggestPrice(item: ItemUpdateIn) {
  const system: ChatMessage = {
    role: 'system',
    content:
      'Ты помощник продавца Авито. Дай рекомендацию по цене на основе данных объявления.',
  };

  const user: ChatMessage = {
    role: 'user',
    content: `Предложи рыночную цену и краткий комментарий.\nОтветь строго в JSON: {"price": number, "comment": string}.\n\nНазвание: ${item.title}\nКатегория: ${item.category}\nТекущая цена: ${item.price}\nОписание: ${item.description ?? 'Нет'}\nХарактеристики: ${stringifyParams(item.params ?? {})}`,
  };

  const content = await chatCompletion([system, user]);
  const parsed = extractJson(content) as { price?: number; comment?: string } | null;
  const price = parsed?.price ?? extractFirstNumber(content) ?? item.price;

  return {
    price: Number(price),
    text: parsed?.comment?.trim() || content.trim(),
  };
}
