export type ScreenId = 'verify' | 'home' | 'create' | 'detail' | 'chat' | 'profile';

export type ConnectionStatus = 'checking' | 'connected' | 'demo' | 'error';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'local' | 'env' | 'default';
}

export interface ReviewKeyword {
  emoji: string;
  label: string;
  count: number;
}

export interface StudentProfile {
  id: string;
  name: string;
  department: string;
  studentYear: string;
  emailPrefix: string;
  isVerified: boolean;
  verifyMethod: 'webmail' | 'student_id';
  avatarUrl: string;
  mannerGrade: string;
  mannerScore: number;
  completionRate: number;
  totalTrades: number;
  repurchaseRate: number;
  avgResponseMinutes: number;
  reviewKeywords: ReviewKeyword[];
}

export type ItemCategory = '전공서적' | '실습기구' | '원룸/자취' | '과잠/굿즈';

export type ItemStatus = 'selling' | 'reserved' | 'sold';

export interface MarketItem {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  avgMarketPrice?: number;
  discountPercent?: number;
  category: ItemCategory;
  department: string;
  sellerId: string;
  sellerName: string;
  sellerDept: string;
  sellerYear: string;
  sellerAvatar: string;
  sellerMannerScore: number;
  sellerMannerGrade: string;
  sellerRepurchaseRate: number;
  images: string[];
  preferredTimes: string[];
  preferredPlaces: string[];
  isTimeDeal?: boolean;
  dealEndsLabel?: string;
  isNegotiable?: boolean;
  status: ItemStatus;
  conditionTags: string[];
  likesCount: number;
  chatsCount: number;
  createdAtLabel: string;
  createdAt: string;
  isLiked?: boolean;
}

export interface AppointmentProposal {
  id: string;
  dateLabel: string;
  timeRange: string;
  durationLabel: string;
  locationTitle: string;
  locationNote: string;
  safetyZoneLabel: string;
  depositAmount: number;
  status: 'proposed' | 'confirmed' | 'reschedule_requested';
}

export interface ChatMessage {
  id: string;
  itemId: string;
  senderId: string;
  senderName: string;
  senderDept?: string;
  senderYear?: string;
  senderAvatar?: string;
  text: string;
  imageUrl?: string;
  messageType: 'text' | 'image' | 'appointment' | 'system';
  appointmentData?: AppointmentProposal;
  timeLabel: string;
  createdAt: string;
  isRead: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  unread: boolean;
  targetScreen: ScreenId;
  itemId?: string;
}

export interface CampusSafetyZone {
  id: string;
  name: string;
  subLabel: string;
  pinX: number;
  pinY: number;
  recommendText: string;
  cctvCount: string;
}
