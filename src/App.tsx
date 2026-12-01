import React, { useCallback, useEffect, useState } from 'react';
import {
  Database,
  Home,
  MessageCircle,
  PlusSquare,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ScreenChat } from './components/ScreenChat';
import { ScreenCreate } from './components/ScreenCreate';
import { ScreenDetail } from './components/ScreenDetail';
import { ScreenHome } from './components/ScreenHome';
import { ScreenProfile } from './components/ScreenProfile';
import { ScreenVerify } from './components/ScreenVerify';
import { SupabaseConfigModal } from './components/SupabaseConfigModal';
import {
  INITIAL_CHAT_MESSAGES,
  INITIAL_MARKET_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROFILE,
} from './data/mockData';
import {
  fetchChatMessagesFromSupabase,
  fetchMarketItemsFromSupabase,
  insertChatMessageToSupabase,
  insertMarketItemToSupabase,
  testSupabaseConnection,
  updateMarketItemInSupabase,
  upsertProfileToSupabase,
} from './lib/supabase';
import type {
  AppointmentProposal,
  ChatMessage,
  ConnectionStatus,
  MarketItem,
  NotificationItem,
  ScreenId,
  StudentProfile,
} from './types/market';

const STORAGE_ITEMS_KEY = 'inha_market_items_v1';
const STORAGE_PROFILE_KEY = 'inha_market_profile_v1';
const STORAGE_CHATS_KEY = 'inha_market_chats_v1';

const SCREEN_SWITCHER_TABS: Array<{ id: ScreenId; label: string }> = [
  { id: 'home', label: '캠퍼스 홈' },
  { id: 'create', label: '물품 등록' },
  { id: 'detail', label: '물품 상세' },
  { id: 'chat', label: '직거래 채팅' },
  { id: 'profile', label: '내 프로필' },
  { id: 'verify', label: '학생 인증' },
];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('home');

  const [profile, setProfile] = useState<StudentProfile>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PROFILE_KEY);
      if (saved) return JSON.parse(saved) as StudentProfile;
    } catch {
      // Ignore parse error
    }
    return INITIAL_PROFILE;
  });

  const [items, setItems] = useState<MarketItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ITEMS_KEY);
      if (saved) return JSON.parse(saved) as MarketItem[];
    } catch {
      // Ignore parse error
    }
    return INITIAL_MARKET_ITEMS;
  });

  const [chatsByItem, setChatsByItem] = useState<Record<string, ChatMessage[]>>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CHATS_KEY);
      if (saved) return JSON.parse(saved) as Record<string, ChatMessage[]>;
    } catch {
      // Ignore parse error
    }
    return INITIAL_CHAT_MESSAGES;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [selectedItemId, setSelectedItemId] = useState<string>('item_detail_calculus');
  const [activeChatItemId, setActiveChatItemId] = useState<string>('item_chat_default');

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('checking');
  const [connectionMessage, setConnectionMessage] = useState<string>('Supabase 연결 상태 확인 중...');
  const [supabaseModalOpen, setSupabaseModalOpen] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const syncWithSupabase = useCallback(async () => {
    setConnectionStatus('checking');
    const result = await testSupabaseConnection();
    setConnectionStatus(result.status);
    setConnectionMessage(result.message);

    if (result.status === 'connected') {
      const remoteItems = await fetchMarketItemsFromSupabase();
      if (remoteItems && remoteItems.length > 0) {
        setItems(remoteItems);
      }
      const remoteMessages = await fetchChatMessagesFromSupabase(activeChatItemId);
      if (remoteMessages && remoteMessages.length > 0) {
        setChatsByItem((prev) => ({
          ...prev,
          [activeChatItemId]: remoteMessages,
        }));
      }
    }
  }, [activeChatItemId]);

  useEffect(() => {
    void syncWithSupabase();
  }, [syncWithSupabase]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota error
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota error
    }
  }, [items]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(chatsByItem));
    } catch {
      // Ignore storage quota error
    }
  }, [chatsByItem]);

  const navigateTo = (screen: ScreenId, itemId?: string) => {
    if (itemId) {
      if (screen === 'detail') setSelectedItemId(itemId);
      if (screen === 'chat') setActiveChatItemId(itemId);
    }
    setPreviousScreen(currentScreen);
    setCurrentScreen(screen);
  };

  const handleSelectItem = (item: MarketItem) => {
    setSelectedItemId(item.id);
    setPreviousScreen(currentScreen);
    setCurrentScreen('detail');
  };

  const handleToggleLike = (itemId: string) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const nextLiked = !it.isLiked;
        const nextCount = Math.max(0, it.likesCount + (nextLiked ? 1 : -1));
        void updateMarketItemInSupabase(itemId, { likesCount: nextCount });
        return {
          ...it,
          isLiked: nextLiked,
          likesCount: nextCount,
        };
      }),
    );
  };

  const handlePublishItem = async (newItem: MarketItem) => {
    setItems((prev) => [newItem, ...prev]);
    const savedRemote = await insertMarketItemToSupabase(newItem);
    setSelectedItemId(newItem.id);
    setCurrentScreen('home');
    showToast(
      savedRemote
        ? '물품이 Supabase DB와 캠퍼스 장터에 등록되었습니다!'
        : '물품이 캠퍼스 장터에 등록되었습니다!',
    );
  };

  const handleStartChat = async (item: MarketItem, customOfferText?: string) => {
    setActiveChatItemId(item.id);
    setPreviousScreen(currentScreen);
    setCurrentScreen('chat');

    const existing = chatsByItem[item.id];
    if (!existing || existing.length === 0) {
      const remoteMsgs = await fetchChatMessagesFromSupabase(item.id);
      if (remoteMsgs && remoteMsgs.length > 0) {
        setChatsByItem((prev) => ({ ...prev, [item.id]: remoteMsgs }));
      } else {
        const seedAppt: AppointmentProposal = {
          id: `appt_${item.id}`,
          dateLabel: '오늘 (수) 12:15 ~ 12:30',
          timeRange: '12:15 ~ 12:30',
          durationLabel: '15분 소요',
          locationTitle: item.preferredPlaces[0] || '인하공전 7호관 종합실습관 1층 로비 벤치',
          locationNote: '상시 보안요원 순찰 및 CCTV 밀집 안심 구역',
          safetyZoneLabel: '7호관 실시간 안전지대',
          depositAmount: 3000,
          status: 'proposed',
        };
        const starterMsgs: ChatMessage[] = [
          {
            id: `msg_init_${Date.now()}`,
            itemId: item.id,
            senderId: 'system',
            senderName: '시스템',
            text: '공강 시간 직거래 약속 제안',
            messageType: 'appointment',
            appointmentData: seedAppt,
            timeLabel: '방금',
            createdAt: new Date().toISOString(),
            isRead: true,
          },
        ];
        setChatsByItem((prev) => ({ ...prev, [item.id]: starterMsgs }));
      }
    }

    if (customOfferText) {
      const offerMsg: ChatMessage = {
        id: `msg_offer_${Date.now()}`,
        itemId: item.id,
        senderId: profile.id,
        senderName: profile.name,
        text: customOfferText,
        messageType: 'text',
        timeLabel: '방금',
        createdAt: new Date().toISOString(),
        isRead: true,
      };
      setChatsByItem((prev) => ({
        ...prev,
        [item.id]: [...(prev[item.id] || []), offerMsg],
      }));
      void insertChatMessageToSupabase(offerMsg);
    }
  };

  const handleSendMessage = async (msg: ChatMessage) => {
    setChatsByItem((prev) => ({
      ...prev,
      [msg.itemId]: [...(prev[msg.itemId] || []), msg],
    }));
    await insertChatMessageToSupabase(msg);
  };

  const handleUpdateAppointment = (
    itemId: string,
    messageId: string,
    updated: AppointmentProposal,
  ) => {
    setChatsByItem((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] || []).map((m) =>
        m.id === messageId ? { ...m, appointmentData: updated } : m,
      ),
    }));
    if (updated.status === 'confirmed') {
      showToast('직거래 약속이 확정되었습니다! (보증금 ₩3,000 예치)');
    }
  };

  const handleCompleteVerification = async (payload: {
    emailPrefix: string;
    method: 'webmail' | 'student_id';
  }) => {
    const nextProfile: StudentProfile = {
      ...profile,
      emailPrefix: payload.emailPrefix,
      verifyMethod: payload.method,
      isVerified: true,
    };
    setProfile(nextProfile);
    await upsertProfileToSupabase(nextProfile);
    setCurrentScreen('home');
    showToast('인하공전 학생 인증이 완료되었습니다!');
  };

  const handleUpdateProfile = async (nextProfile: StudentProfile) => {
    setProfile(nextProfile);
    await upsertProfileToSupabase(nextProfile);
    showToast('프로필 정보가 저장되었습니다.');
  };

  const handleMarkSold = (itemId: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, status: 'sold' } : it)),
    );
    void updateMarketItemInSupabase(itemId, { status: 'sold' });
    showToast('거래 완료 상태로 변경되었습니다.');
  };

  const detailItem = items.find((i) => i.id === selectedItemId) || items[0];
  const chatItem = items.find((i) => i.id === activeChatItemId) || items[items.length - 1] || items[0];
  const activeChatMessages = chatsByItem[chatItem.id] || INITIAL_CHAT_MESSAGES.item_chat_default || [];

  return (
    <div className="min-h-screen bg-[#EFEAF8] text-[#1D1829]">
      {/* Desktop / Top Utility Bar: Screen Switcher + Supabase Connection Config */}
      <header className="sticky top-0 z-40 border-b border-[#E3DCF2] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#4C2A85] text-white shadow-xs">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold tracking-tight text-[#1D1829]">
              인하공전 마켓
            </span>
          </div>

          {/* Quick Screen Switcher Bar */}
          <nav
            aria-label="화면 전환 바"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl bg-[#F4F0FA] p-1"
          >
            {SCREEN_SWITCHER_TABS.map((tab) => {
              const active = currentScreen === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTo(tab.id)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#4C2A85] text-white shadow-2xs'
                      : 'text-[#5E5772] hover:bg-white hover:text-[#4C2A85]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Supabase Connection Button */}
          <button
            type="button"
            onClick={() => setSupabaseModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DFD6F3] bg-white px-3 py-1.5 text-xs font-bold text-[#1D1829] shadow-2xs transition hover:border-[#4C2A85] hover:bg-[#FAF8FE]"
          >
            <Database className="h-3.5 w-3.5 text-[#4C2A85]" />
            <span className="hidden sm:inline">Supabase 연결 설정</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                connectionStatus === 'connected'
                  ? 'bg-emerald-100 text-emerald-800'
                  : connectionStatus === 'checking'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-[#F3EEFF] text-[#4C2A85]'
              }`}
            >
              {connectionStatus === 'connected'
                ? '연결됨'
                : connectionStatus === 'checking'
                  ? '확인중'
                  : '데모 모드'}
            </span>
          </button>
        </div>
      </header>

      {/* Global Toast */}
      {toastText && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#1D1829] px-4 py-2 text-xs font-bold text-white shadow-xl">
          {toastText}
        </div>
      )}

      {/* Centered Mobile App Frame (440px ~ 480px) */}
      <main className="mx-auto flex justify-center sm:py-5">
        <div className="relative flex min-h-[calc(100vh-58px)] w-full max-w-[460px] flex-col overflow-hidden bg-white sm:min-h-[820px] sm:rounded-[34px] sm:border sm:border-[#DFD6F3] sm:shadow-2xl sm:shadow-[#4C2A85]/10">
          <div className="flex-1 overflow-y-auto">
            {currentScreen === 'verify' && (
              <ScreenVerify
                initialEmailPrefix={profile.emailPrefix}
                onComplete={handleCompleteVerification}
                onClose={() => setCurrentScreen('home')}
              />
            )}

            {currentScreen === 'home' && (
              <ScreenHome
                items={items}
                notifications={notifications}
                isVerified={profile.isVerified}
                onSelectItem={handleSelectItem}
                onToggleLike={handleToggleLike}
                onNavigate={navigateTo}
                onMarkNotificationsRead={() =>
                  setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                }
              />
            )}

            {currentScreen === 'create' && (
              <ScreenCreate profile={profile} onPublishItem={handlePublishItem} />
            )}

            {currentScreen === 'detail' && (
              <ScreenDetail
                item={detailItem}
                onBack={() =>
                  setCurrentScreen(previousScreen === 'detail' ? 'home' : previousScreen)
                }
                onToggleLike={handleToggleLike}
                onStartChat={handleStartChat}
                onOpenVerify={() => navigateTo('verify')}
              />
            )}

            {currentScreen === 'chat' && (
              <ScreenChat
                item={chatItem}
                profile={profile}
                messages={activeChatMessages}
                onBack={() =>
                  setCurrentScreen(previousScreen === 'chat' ? 'home' : previousScreen)
                }
                onSendMessage={handleSendMessage}
                onUpdateAppointment={handleUpdateAppointment}
              />
            )}

            {currentScreen === 'profile' && (
              <ScreenProfile
                profile={profile}
                items={items}
                onUpdateProfile={handleUpdateProfile}
                onSelectItem={handleSelectItem}
                onMarkSold={handleMarkSold}
                onOpenVerify={() => navigateTo('verify')}
              />
            )}
          </div>

          {/* Bottom Tab Navigation Bar (shown on main app screens) */}
          {currentScreen !== 'verify' && (
            <nav
              aria-label="하단 탭 네비게이션"
              className="sticky bottom-0 z-30 grid h-16 grid-cols-4 items-center border-t border-[#EDE9F6] bg-white/95 px-2 backdrop-blur-md"
            >
              {[
                { id: 'home' as const, label: '캠퍼스 홈', icon: Home },
                { id: 'create' as const, label: '물품 등록', icon: PlusSquare },
                { id: 'chat' as const, label: '직거래 채팅', icon: MessageCircle },
                { id: 'profile' as const, label: '내 프로필', icon: User },
              ].map((tab) => {
                const Icon = tab.icon;
                const active =
                  currentScreen === tab.id ||
                  (tab.id === 'home' && currentScreen === 'detail');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => navigateTo(tab.id)}
                    className={`flex h-full flex-col items-center justify-center gap-1 transition ${
                      active ? 'text-[#4C2A85]' : 'text-[#8C859E] hover:text-[#4C2A85]'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
                    <span className={`text-[10px] ${active ? 'font-extrabold' : 'font-semibold'}`}>
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </main>

      <SupabaseConfigModal
        isOpen={supabaseModalOpen}
        connectionStatus={connectionStatus}
        connectionMessage={connectionMessage}
        onClose={() => setSupabaseModalOpen(false)}
        onStatusUpdated={(status, msg) => {
          setConnectionStatus(status);
          setConnectionMessage(msg);
          void syncWithSupabase();
        }}
      />
    </div>
  );
}
