"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Chip, Spinner } from "@heroui/react";
import { Camera, ExternalLink, ShieldAlert } from "lucide-react";
import {
	screenCaptures,
	type ScreenCaptureEventItem,
	type ScreenCaptureUserSummary,
	type UserScreenCaptureRole,
} from "@/app/services/admin";
import { getAdminErrorMessage } from "@/shared/lib/http/admin-fetch";

interface Props {
	userId: string;
	country?: "kr" | "jp" | null;
	compact?: boolean;
}

function formatKst(value: string): string {
	return new Intl.DateTimeFormat("sv-SE", {
		timeZone: "Asia/Seoul",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hour12: false,
	}).format(new Date(value));
}

function formatGender(gender?: string | null): string | null {
	if (!gender) return null;
	const upper = gender.toUpperCase();
	if (upper === "MALE") return "남";
	if (upper === "FEMALE") return "여";
	return gender;
}

function formatUserSummary(
	summary: ScreenCaptureUserSummary | null,
	fallbackId: string | null,
): string {
	if (!summary) return fallbackId ?? "-";
	const meta = [
		formatGender(summary.gender),
		summary.age ? `${summary.age}` : null,
		summary.universityName,
	]
		.filter(Boolean)
		.join(" · ");
	const name = summary.name ?? summary.id;
	return meta ? `${name} (${meta})` : name;
}

function formatPlatform(platform?: string | null): string {
	if (platform === "ios") return "iOS";
	if (platform === "android") return "Android";
	return "미확인";
}

function CaptureItemCard({
	item,
	subjectUserId,
}: {
	item: ScreenCaptureEventItem;
	subjectUserId: string;
}) {
	const isCapturer = item.userId === subjectUserId;
	const counterpartId = isCapturer ? item.targetUserId : item.userId;
	const counterpartSummary = isCapturer ? item.target : item.capturer;
	const isHighFrequency = item.captureCount24h >= 3;

	return (
		<div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-wrap items-center gap-1.5">
					<Chip
						size="sm"
						className={
							isCapturer
								? "bg-amber-100 text-amber-800"
								: "bg-slate-200 text-slate-700"
						}
					>
						{isCapturer ? "캡처함" : "캡처 당함"}
					</Chip>
					<span className="font-semibold text-neutral-900">
						{item.screenLabel}
					</span>
					<span className="font-mono text-xs text-neutral-500">
						({item.screen})
					</span>
					<Chip
						size="sm"
						className={
							isHighFrequency
								? "bg-red-100 text-red-700"
								: item.captureCount24h === 2
									? "bg-orange-100 text-orange-700"
									: "bg-neutral-200 text-neutral-700"
						}
					>
						24h {item.captureCount24h}회{isHighFrequency ? " ⚠️" : ""}
					</Chip>
				</div>
				<span className="whitespace-nowrap text-xs text-neutral-500">
					{formatKst(item.createdAt)} KST
				</span>
			</div>

			<div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-700">
				<div>
					<span className="text-neutral-500">
						{isCapturer ? "대상 상대: " : "캡처한 회원: "}
					</span>
					{counterpartId ? (
						<Link
							href={`/admin/users/appearance?userId=${encodeURIComponent(counterpartId)}`}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
						>
							{formatUserSummary(counterpartSummary, counterpartId)}
							<ExternalLink className="h-3 w-3" />
						</Link>
					) : (
						<span>목록/공통 화면 (상대 없음)</span>
					)}
				</div>

				{item.chatRoomId && (
					<div>
						<span className="text-neutral-500">채팅방: </span>
						<span className="font-mono">{item.chatRoomId}</span>
					</div>
				)}

				<div>
					<span className="text-neutral-500">환경: </span>
					<span>
						{formatPlatform(item.platform)} · {item.country.toUpperCase()}
					</span>
				</div>
			</div>
		</div>
	);
}

export function UserScreenCaptureHistory({
	userId,
	country,
	compact = false,
}: Props) {
	const [role, setRole] = useState<UserScreenCaptureRole>("all");
	const effectiveRole: UserScreenCaptureRole = compact ? "all" : role;
	const limit = compact ? 5 : 30;

	const { data, isLoading, isError, error } = useQuery({
		queryKey: [
			"screen-captures-user",
			userId,
			country ?? "default",
			compact ? "compact" : effectiveRole,
		],
		queryFn: () =>
			screenCaptures.getUserHistory(
				userId,
				{ limit, role: effectiveRole },
				country ?? null,
			),
		enabled: Boolean(userId),
		staleTime: 60_000,
	});

	if (isLoading) {
		return (
			<div className="flex items-center gap-2 py-4 text-sm text-neutral-600">
				<Spinner aria-label="불러오는 중" size="sm" />
				<span>캡처 이력을 불러오는 중입니다...</span>
			</div>
		);
	}

	if (isError) {
		return (
			<Alert status="danger" role="alert">
				<Alert.Content>
					{getAdminErrorMessage(error, "화면 캡처 이력을 불러오지 못했습니다.")}
				</Alert.Content>
			</Alert>
		);
	}

	const asCapturerCount = data?.asCapturerCount ?? 0;
	const asCapturerCount24h = data?.asCapturerCount24h ?? 0;
	const asTargetCount = data?.asTargetCount ?? 0;
	const items = data?.items ?? [];

	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-wrap items-center gap-2">
					<Chip
						size="sm"
						className={
							asCapturerCount24h >= 3
								? "bg-red-100 text-red-700"
								: asCapturerCount > 0
									? "bg-amber-100 text-amber-800"
									: "bg-neutral-100 text-neutral-700"
						}
					>
						{asCapturerCount24h >= 3 ? (
							<ShieldAlert className="mr-1 inline h-3.5 w-3.5" />
						) : (
							<Camera className="mr-1 inline h-3.5 w-3.5" />
						)}
						캡처함 {asCapturerCount}건 (24h {asCapturerCount24h}회)
					</Chip>
					<Chip size="sm" className="bg-neutral-100 text-neutral-700">
						캡처 당함 {asTargetCount}건
					</Chip>
				</div>

				<Link
					href={`/admin/screen-captures?search=${encodeURIComponent(userId)}`}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
				>
					전체 캡처 이력에서 보기
					<ExternalLink className="h-3 w-3" />
				</Link>
			</div>

			{!compact && (
				<div className="flex flex-wrap gap-2">
					{(
						[
							["all", "전체"],
							["capturer", "캡처함"],
							["target", "캡처 당함"],
						] as const
					).map(([value, label]) => (
						<Button
							key={value}
							size="sm"
							variant={role === value ? "primary" : "secondary"}
							onPress={() => setRole(value)}
						>
							{label}
						</Button>
					))}
				</div>
			)}

			{items.length === 0 ? (
				<p className="py-3 text-sm text-neutral-500">
					보호 화면 캡처 이력이 없습니다.
				</p>
			) : (
				<div className="flex flex-col gap-2">
					{items.map((item) => (
						<CaptureItemCard
							key={item.id}
							item={item}
							subjectUserId={userId}
						/>
					))}
				</div>
			)}
		</div>
	);
}
