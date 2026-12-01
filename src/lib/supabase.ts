import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ChatMessage,
  ConnectionStatus,
  MarketItem,
  StudentProfile,
  SupabaseConfig,
} from '../types/market';

const STORAGE_URL_KEY = 'inha_market_supabase_url';
const STORAGE_ANON_KEY = 'inha_market_supabase_anon_key';

const DEFAULT_SUPABASE_URL = 'https://shepefaorpzhlmakfbeu.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_YsheYkjRWhbttTwmJL7UyA_W9gGslM8';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseConfig(): SupabaseConfig {
  const localUrl =
    typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_URL_KEY)?.trim() : '';
  const localKey =
    typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_ANON_KEY)?.trim() : '';

  if (localUrl && localKey) {
    return { url: localUrl, anonKey: localKey, source: 'local' };
  }

  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  return {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
    source: 'default',
  };
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  if (typeof window === 'undefined') return;
  const cleanUrl = url.trim();
  const cleanKey = anonKey.trim();
  if (cleanUrl && cleanKey) {
    window.localStorage.setItem(STORAGE_URL_KEY, cleanUrl);
    window.localStorage.setItem(STORAGE_ANON_KEY, cleanKey);
  }
  cachedClient = null;
  cachedSignature = '';
}

export function clearLocalSupabaseConfig(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_URL_KEY);
  window.localStorage.removeItem(STORAGE_ANON_KEY);
  cachedClient = null;
  cachedSignature = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) return null;

  const signature = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: false,
      },
    });
    cachedSignature = signature;
    return cachedClient;
  } catch {
    return null;
  }
}

export interface ConnectionCheckResult {
  status: ConnectionStatus;
  message: string;
  tablesReady: boolean;
  bucketReady: boolean;
}

export async function testSupabaseConnection(): Promise<ConnectionCheckResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      status: 'demo',
      message: 'Supabase URL 또는 Anon Key가 설정되지 않아 데모 모드로 동작 중입니다.',
      tablesReady: false,
      bucketReady: false,
    };
  }

  try {
    const { error: itemsError } = await client
      .from('market_items')
      .select('id', { count: 'exact', head: true });

    let bucketReady = false;
    try {
      const { error: storageError } = await client.storage.from('market-images').list('', {
        limit: 1,
      });
      bucketReady = !storageError;
    } catch {
      bucketReady = false;
    }

    if (itemsError) {
      return {
        status: 'demo',
        message: `Supabase 연결됨 — 테이블(market_items) 미생성 또는 접근 제한으로 데모 모드 전환 (${itemsError.message})`,
        tablesReady: false,
        bucketReady,
      };
    }

    return {
      status: 'connected',
      message: bucketReady
        ? 'Supabase DB 및 market-images 스토리지 연결 완료'
        : 'Supabase DB 연결 완료 (스토리지 미설정 시 로컬 미리보기로 대체)',
      tablesReady: true,
      bucketReady,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '네트워크 오류';
    return {
      status: 'demo',
      message: `연결 확인 실패 (${msg}) — 데모 모드로 동작합니다.`,
      tablesReady: false,
      bucketReady: false,
    };
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadMarketImage(
  fileOrDataUrl: File | string,
  folder = 'items',
): Promise<{ url: string; storedInSupabase: boolean }> {
  const client = getSupabaseClient();
  if (!client) {
    if (typeof fileOrDataUrl === 'string') {
      return { url: fileOrDataUrl, storedInSupabase: false };
    }
    const localUrl = await fileToDataUrl(fileOrDataUrl);
    return { url: localUrl, storedInSupabase: false };
  }

  try {
    const blob =
      typeof fileOrDataUrl === 'string' ? dataUrlToBlob(fileOrDataUrl) : fileOrDataUrl;
    const ext =
      typeof fileOrDataUrl === 'string'
        ? 'jpg'
        : fileOrDataUrl.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await client.storage
      .from('market-images')
      .upload(filePath, blob, { upsert: true, contentType: blob.type || 'image/jpeg' });

    if (error) {
      const fallback =
        typeof fileOrDataUrl === 'string' ? fileOrDataUrl : await fileToDataUrl(fileOrDataUrl);
      return { url: fallback, storedInSupabase: false };
    }

    const { data } = client.storage.from('market-images').getPublicUrl(filePath);
    return { url: data.publicUrl, storedInSupabase: true };
  } catch {
    const fallback =
      typeof fileOrDataUrl === 'string' ? fileOrDataUrl : await fileToDataUrl(fileOrDataUrl);
    return { url: fallback, storedInSupabase: false };
  }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
}

// DB Mapping helpers (snake_case <-> camelCase)
function mapRowToItem(row: Record<string, unknown>): MarketItem {
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    price: Number(row.price ?? 0),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    avgMarketPrice: row.avg_market_price != null ? Number(row.avg_market_price) : undefined,
    discountPercent: row.discount_percent != null ? Number(row.discount_percent) : undefined,
    category: (row.category as MarketItem['category']) || '전공서적',
    department: String(row.department ?? '전체'),
    sellerId: String(row.seller_id ?? 'user_inha'),
    sellerName: String(row.seller_name ?? '인하 학우'),
    sellerDept: String(row.seller_dept ?? '항공기계과'),
    sellerYear: String(row.seller_year ?? '23학번'),
    sellerAvatar: String(
      row.seller_avatar ?? '/src/assets/images/student_profile_avatar_1796113438778.jpg',
    ),
    sellerMannerScore: Number(row.seller_manner_score ?? 4.45),
    sellerMannerGrade: String(row.seller_manner_grade ?? 'A+'),
    sellerRepurchaseRate: Number(row.seller_repurchase_rate ?? 98),
    images: Array.isArray(row.images) ? (row.images as string[]) : [],
    preferredTimes: Array.isArray(row.preferred_times) ? (row.preferred_times as string[]) : [],
    preferredPlaces: Array.isArray(row.preferred_places) ? (row.preferred_places as string[]) : [],
    isTimeDeal: Boolean(row.is_time_deal),
    dealEndsLabel: row.deal_ends_label ? String(row.deal_ends_label) : undefined,
    isNegotiable: Boolean(row.is_negotiable),
    status: (row.status as MarketItem['status']) || 'selling',
    conditionTags: Array.isArray(row.condition_tags) ? (row.condition_tags as string[]) : [],
    likesCount: Number(row.likes_count ?? 0),
    chatsCount: Number(row.chats_count ?? 0),
    createdAtLabel: String(row.created_at_label ?? '방금 전'),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    isLiked: false,
  };
}

export async function fetchMarketItemsFromSupabase(): Promise<MarketItem[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('market_items')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !data || data.length === 0) return null;
    return data.map((row) => mapRowToItem(row as Record<string, unknown>));
  } catch {
    return null;
  }
}

export async function insertMarketItemToSupabase(item: MarketItem): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const { error } = await client.from('market_items').insert({
      id: item.id,
      title: item.title,
      description: item.description,
      price: item.price,
      original_price: item.originalPrice ?? null,
      avg_market_price: item.avgMarketPrice ?? null,
      discount_percent: item.discountPercent ?? null,
      category: item.category,
      department: item.department,
      seller_id: item.sellerId,
      seller_name: item.sellerName,
      seller_dept: item.sellerDept,
      seller_year: item.sellerYear,
      seller_avatar: item.sellerAvatar,
      seller_manner_score: item.sellerMannerScore,
      seller_manner_grade: item.sellerMannerGrade,
      seller_repurchase_rate: item.sellerRepurchaseRate,
      images: item.images,
      preferred_times: item.preferredTimes,
      preferred_places: item.preferredPlaces,
      is_time_deal: Boolean(item.isTimeDeal),
      deal_ends_label: item.dealEndsLabel ?? null,
      is_negotiable: Boolean(item.isNegotiable),
      status: item.status,
      condition_tags: item.conditionTags,
      likes_count: item.likesCount,
      chats_count: item.chatsCount,
      created_at_label: item.createdAtLabel,
      created_at: item.createdAt,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function updateMarketItemInSupabase(
  id: string,
  patch: Partial<Pick<MarketItem, 'likesCount' | 'status' | 'chatsCount'>>,
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const payload: Record<string, unknown> = {};
    if (patch.likesCount !== undefined) payload.likes_count = patch.likesCount;
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.chatsCount !== undefined) payload.chats_count = patch.chatsCount;
    const { error } = await client.from('market_items').update(payload).eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

export async function fetchChatMessagesFromSupabase(itemId: string): Promise<ChatMessage[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('chat_messages')
      .select('*')
      .eq('item_id', itemId)
      .order('created_at', { ascending: true });
    if (error || !data || data.length === 0) return null;
    return data.map((row) => ({
      id: String(row.id),
      itemId: String(row.item_id),
      senderId: String(row.sender_id),
      senderName: String(row.sender_name),
      senderDept: row.sender_dept ? String(row.sender_dept) : undefined,
      senderYear: row.sender_year ? String(row.sender_year) : undefined,
      senderAvatar: row.sender_avatar ? String(row.sender_avatar) : undefined,
      text: String(row.text ?? ''),
      imageUrl: row.image_url ? String(row.image_url) : undefined,
      messageType: (row.message_type as ChatMessage['messageType']) || 'text',
      appointmentData: row.appointment_data
        ? (row.appointment_data as ChatMessage['appointmentData'])
        : undefined,
      timeLabel: String(row.time_label ?? '방금'),
      createdAt: String(row.created_at ?? new Date().toISOString()),
      isRead: Boolean(row.is_read ?? true),
    }));
  } catch {
    return null;
  }
}

export async function insertChatMessageToSupabase(message: ChatMessage): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const { error } = await client.from('chat_messages').insert({
      id: message.id,
      item_id: message.itemId,
      sender_id: message.senderId,
      sender_name: message.senderName,
      sender_dept: message.senderDept ?? null,
      sender_year: message.senderYear ?? null,
      sender_avatar: message.senderAvatar ?? null,
      text: message.text,
      image_url: message.imageUrl ?? null,
      message_type: message.messageType,
      appointment_data: message.appointmentData ?? null,
      time_label: message.timeLabel,
      created_at: message.createdAt,
      is_read: message.isRead,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function upsertProfileToSupabase(profile: StudentProfile): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const { error } = await client.from('student_profiles').upsert({
      id: profile.id,
      name: profile.name,
      department: profile.department,
      student_year: profile.studentYear,
      email_prefix: profile.emailPrefix,
      is_verified: profile.isVerified,
      verify_method: profile.verifyMethod,
      avatar_url: profile.avatarUrl,
      manner_grade: profile.mannerGrade,
      manner_score: profile.mannerScore,
      completion_rate: profile.completionRate,
      total_trades: profile.totalTrades,
      repurchase_rate: profile.repurchaseRate,
      avg_response_minutes: profile.avgResponseMinutes,
    });
    return !error;
  } catch {
    return false;
  }
}

export const SUPABASE_SETUP_SQL = `-- 인하공전 마켓 Supabase 테이블 & 스토리지 초기화 SQL
create table if not exists public.student_profiles (
  id text primary key,
  name text not null,
  department text not null,
  student_year text not null,
  email_prefix text not null,
  is_verified boolean default false,
  verify_method text default 'webmail',
  avatar_url text,
  manner_grade text default 'A+',
  manner_score numeric default 4.45,
  completion_rate numeric default 98.8,
  total_trades integer default 38,
  repurchase_rate integer default 99,
  avg_response_minutes integer default 5,
  updated_at timestamptz default now()
);

create table if not exists public.market_items (
  id text primary key,
  title text not null,
  description text not null,
  price integer not null,
  original_price integer,
  avg_market_price integer,
  discount_percent integer,
  category text not null,
  department text not null,
  seller_id text not null,
  seller_name text not null,
  seller_dept text not null,
  seller_year text not null,
  seller_avatar text,
  seller_manner_score numeric default 4.45,
  seller_manner_grade text default 'A+',
  seller_repurchase_rate integer default 98,
  images jsonb default '[]'::jsonb,
  preferred_times jsonb default '[]'::jsonb,
  preferred_places jsonb default '[]'::jsonb,
  is_time_deal boolean default false,
  deal_ends_label text,
  is_negotiable boolean default false,
  status text default 'selling',
  condition_tags jsonb default '[]'::jsonb,
  likes_count integer default 0,
  chats_count integer default 0,
  created_at_label text default '방금 전',
  created_at timestamptz default now()
);

create table if not exists public.chat_messages (
  id text primary key,
  item_id text not null,
  sender_id text not null,
  sender_name text not null,
  sender_dept text,
  sender_year text,
  sender_avatar text,
  text text not null,
  image_url text,
  message_type text default 'text',
  appointment_data jsonb,
  time_label text not null,
  created_at timestamptz default now(),
  is_read boolean default true
);

alter table public.student_profiles enable row level security;
alter table public.market_items enable row level security;
alter table public.chat_messages enable row level security;

create policy "Allow public read/write profiles" on public.student_profiles for all using (true) with check (true);
create policy "Allow public read/write items" on public.market_items for all using (true) with check (true);
create policy "Allow public read/write messages" on public.chat_messages for all using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('market-images', 'market-images', true)
on conflict (id) do nothing;

create policy "Public read market-images" on storage.objects for select using (bucket_id = 'market-images');
create policy "Public upload market-images" on storage.objects for insert with check (bucket_id = 'market-images');
`;
