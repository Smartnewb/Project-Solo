"use client";
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Spinner, Tabs } from '@heroui/react';
import { MessageCircle, Landmark, ChartNoAxesCombined } from 'lucide-react';
import ChatManagementTab from './components/ChatManagementTab';
import ChatRefundTab from './components/ChatRefundTab';
import ChatStatsTab from './components/ChatStatsTab';

function ChatPageV2Content() {
  const searchParams = useSearchParams();
  const deepLinkedChatRoomId = searchParams?.get('chatRoomId')?.trim() || null;
  const [tab, setTab] = useState('management');
  return <section className="space-y-4"><h1 className="flex items-center gap-2 text-2xl font-bold"><MessageCircle aria-hidden="true" size={24} />채팅 관리</h1>
    <Tabs selectedKey={tab} onSelectionChange={key => setTab(String(key))}>
      <Tabs.List aria-label="채팅 관리 탭"><Tabs.Tab id="management"><MessageCircle aria-hidden="true" size={16} />채팅방 조회</Tabs.Tab><Tabs.Tab id="refund"><Landmark aria-hidden="true" size={16} />채팅 환불</Tabs.Tab><Tabs.Tab id="stats"><ChartNoAxesCombined aria-hidden="true" size={16} />채팅 통계</Tabs.Tab></Tabs.List>
      <Tabs.Panel id="management" className="pt-4">{tab === 'management' && <ChatManagementTab initialChatRoomId={deepLinkedChatRoomId} />}</Tabs.Panel>
      <Tabs.Panel id="refund" className="pt-4">{tab === 'refund' && <ChatRefundTab />}</Tabs.Panel>
      <Tabs.Panel id="stats" className="pt-4">{tab === 'stats' && <ChatStatsTab />}</Tabs.Panel>
    </Tabs>
  </section>;
}

export default function ChatPageV2() {
  return (
    <Suspense fallback={<div className="flex justify-center py-12"><Spinner aria-label="채팅 관리 불러오는 중" /></div>}>
      <ChatPageV2Content />
    </Suspense>
  );
}
