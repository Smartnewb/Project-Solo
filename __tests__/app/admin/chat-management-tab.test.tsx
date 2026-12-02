import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import ChatManagementTab from '@/app/admin/chat/components/ChatManagementTab';

const mockGetChatRooms = jest.fn();
const mockGetChatMessages = jest.fn();

const buildChatRoom = (id: string) => ({
  id,
  male: { id: 'm', name: 'M', profileImage: '' },
  female: { id: 'f', name: 'F', profileImage: '' },
  isActive: true,
  lastMessageAt: null,
  createdAt: '2024-01-01T00:00:00Z',
});

jest.mock('@/app/services/chat', () => {
  return {
    __esModule: true,
    default: {
      getChatRooms: (...args: any[]) => mockGetChatRooms(...args),
      getChatMessages: (...args: any[]) => mockGetChatMessages(...args),
      exportChatsToCsv: jest.fn().mockResolvedValue(undefined),
    },
  };
});

jest.mock('@/app/services/admin', () => ({
  __esModule: true,
  default: {
    userAppearance: {
      getUserDetails: jest.fn().mockResolvedValue({}),
    },
  },
}));

jest.mock('@/components/admin/appearance/UserDetailModal', () => ({
  __esModule: true,
  default: () => <div data-testid="user-detail-modal" />,
}));

describe('ChatManagementTab preset pagination bug', () => {
  beforeEach(() => {
    mockGetChatRooms.mockReset();
    mockGetChatMessages.mockReset();
    mockGetChatMessages.mockResolvedValue({ messages: [] });
    mockGetChatRooms.mockResolvedValue({
      chatRooms: Array.from({ length: 20 }, (_, i) => buildChatRoom(`room-${i}`)),
      total: 60,
      appliedStartDate: '2024-01-01',
      appliedEndDate: '2024-01-01',
    });
  });

  it('resets to page 1 when a date preset is clicked after navigating to a later page', async () => {
    render(<ChatManagementTab />);

    await waitFor(() => {
      expect(mockGetChatRooms).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, preset: '7days' })
      );
    });

    mockGetChatRooms.mockClear();

    await waitFor(() => {
      expect(screen.getAllByText('M · F').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }));

    await waitFor(() => {
      expect(mockGetChatRooms.mock.calls.some((call) => call[0].page === 2)).toBe(true);
    });

    mockGetChatRooms.mockClear();
    mockGetChatRooms.mockResolvedValueOnce({
      chatRooms: [],
      total: 0,
      appliedStartDate: '2024-01-02',
      appliedEndDate: '2024-01-02',
    });

    const todayButton = screen.getByRole('button', { name: '오늘' });
    fireEvent.click(todayButton);

    await waitFor(() => {
      expect(mockGetChatRooms).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, preset: 'today' })
      );
    });

    const staleCalls = mockGetChatRooms.mock.calls.filter(
      ([args]) => args.page !== 1 && args.preset === 'today'
    );
    expect(staleCalls).toHaveLength(0);
  }, 15000);

  it('auto-opens chat detail modal and fetches messages when initialChatRoomId is provided', async () => {
    mockGetChatMessages.mockResolvedValue({
      messages: [
        {
          id: 'msg-1',
          senderId: 'm',
          senderName: 'M',
          content: '슬랙 딥링크 테스트 메시지',
          messageType: 'text',
          mediaUrl: null,
          createdAt: '2024-01-01T00:00:00Z',
        },
      ],
    });

    render(<ChatManagementTab initialChatRoomId="deep-room-999" />);

    await waitFor(() => {
      expect(mockGetChatMessages).toHaveBeenCalledWith(
        expect.objectContaining({ chatRoomId: 'deep-room-999', limit: 50 }),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('슬랙 딥링크 테스트 메시지')).toBeInTheDocument();
    });
  });
});
