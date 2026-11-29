import React from "react";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UserScreenCaptureHistory } from "./UserScreenCaptureHistory";
import { screenCaptures } from "@/app/services/admin";

jest.mock("@/app/services/admin", () => ({
	screenCaptures: {
		getUserHistory: jest.fn(),
	},
}));

const mockedGetUserHistory = screenCaptures.getUserHistory as jest.Mock;

function renderWithQuery(ui: React.ReactElement) {
	const client = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
		},
	});
	return render(
		<QueryClientProvider client={client}>{ui}</QueryClientProvider>,
	);
}

beforeEach(() => {
	mockedGetUserHistory.mockReset();
});

test("renders summary counts, capture items, and switches role filter", async () => {
	mockedGetUserHistory.mockResolvedValue({
		userId: "user-1",
		asCapturerCount: 2,
		asCapturerCount24h: 2,
		asTargetCount: 1,
		items: [
			{
				id: "cap-1",
				userId: "user-1",
				screen: "chat_room",
				screenLabel: "채팅방",
				targetUserId: "target-1",
				chatRoomId: "room-1",
				platform: "ios",
				country: "kr",
				captureCount24h: 2,
				createdAt: "2026-11-28T19:43:21.000Z",
				capturer: {
					id: "user-1",
					name: "홍길동",
					gender: "MALE",
					age: 24,
					universityName: "서울대학교",
					country: "kr",
				},
				target: {
					id: "target-1",
					name: "김영희",
					gender: "FEMALE",
					age: 22,
					universityName: "연세대학교",
					country: "kr",
				},
			},
			{
				id: "cap-2",
				userId: "other-2",
				screen: "partner_profile",
				screenLabel: "상대 프로필",
				targetUserId: "user-1",
				chatRoomId: null,
				platform: "android",
				country: "kr",
				captureCount24h: 3,
				createdAt: "2026-11-28T18:00:00.000Z",
				capturer: {
					id: "other-2",
					name: "이철수",
					gender: "MALE",
					age: 26,
					universityName: "고려대학교",
					country: "kr",
				},
				target: null,
			},
		],
	});

	const user = userEvent.setup();
	renderWithQuery(<UserScreenCaptureHistory userId="user-1" />);

	await waitFor(() =>
		expect(screen.getByText("캡처함 2건 (24h 2회)")).toBeInTheDocument(),
	);
	expect(screen.getByText("캡처 당함 1건")).toBeInTheDocument();
	expect(screen.getByText("채팅방")).toBeInTheDocument();
	expect(screen.getByText("상대 프로필")).toBeInTheDocument();
	expect(screen.getByText(/김영희/)).toBeInTheDocument();
	expect(screen.getByText(/이철수/)).toBeInTheDocument();
	expect(screen.getByText(/room-1/)).toBeInTheDocument();

	await user.click(screen.getByRole("button", { name: "캡처함" }));
	await waitFor(() =>
		expect(mockedGetUserHistory).toHaveBeenLastCalledWith(
			"user-1",
			{ limit: 30, role: "capturer" },
			null,
		),
	);
});

test("renders empty state when there is no capture history", async () => {
	mockedGetUserHistory.mockResolvedValue({
		userId: "user-2",
		asCapturerCount: 0,
		asCapturerCount24h: 0,
		asTargetCount: 0,
		items: [],
	});

	renderWithQuery(
		<UserScreenCaptureHistory userId="user-2" country="jp" compact />,
	);

	await waitFor(() =>
		expect(
			screen.getByText("보호 화면 캡처 이력이 없습니다."),
		).toBeInTheDocument(),
	);
	expect(mockedGetUserHistory).toHaveBeenCalledWith(
		"user-2",
		{ limit: 5, role: "all" },
		"jp",
	);
});

test("renders error alert when API fails", async () => {
	mockedGetUserHistory.mockRejectedValue(new Error("서버 오류"));

	renderWithQuery(<UserScreenCaptureHistory userId="user-3" />);

	await waitFor(() =>
		expect(screen.getByRole("alert")).toHaveTextContent("서버 오류"),
	);
});
