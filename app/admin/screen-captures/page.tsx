"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import {
	Alert,
	Button,
	Chip,
	Input,
	Label,
	ListBox,
	Select,
	Spinner,
	TextField,
} from "@heroui/react";
import { Copy, ExternalLink, Search } from "lucide-react";
import AdminService, {
	SCREEN_CAPTURE_OPTIONS,
	type ScreenCaptureEventItem,
	type ScreenCaptureListParams,
	type ScreenCaptureUserSummary,
} from "@/app/services/admin";
import { getAdminErrorMessage } from "@/shared/lib/http/admin-fetch";
import { useToast } from "@/shared/ui/admin/toast/toast-context";

const LIMIT = 50;

interface Filters {
	search: string;
	screen: string;
	platform: "" | "ios" | "android";
	minCount24h: "" | "2" | "3";
	from: string;
	to: string;
}

const EMPTY_FILTERS: Filters = {
	search: "",
	screen: "",
	platform: "",
	minCount24h: "",
	from: "",
	to: "",
};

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

function formatPlatform(platform?: string | null): string {
	if (platform === "ios") return "iOS";
	if (platform === "android") return "Android";
	return "미확인";
}

function UserCell({
	userId,
	summary,
	emptyLabel,
	onQuickSearch,
}: {
	userId: string | null;
	summary: ScreenCaptureUserSummary | null;
	emptyLabel: string;
	onQuickSearch: (id: string) => void;
}) {
	if (!userId) {
		return <span className="text-neutral-400">{emptyLabel}</span>;
	}

	const meta = summary
		? [
				formatGender(summary.gender),
				summary.age ? `${summary.age}` : null,
				summary.universityName,
			]
				.filter(Boolean)
				.join(" · ")
		: null;

	return (
		<div className="flex flex-col gap-0.5">
			<div className="flex items-center gap-1.5">
				<Link
					href={`/admin/users/appearance?userId=${encodeURIComponent(userId)}`}
					target="_blank"
					rel="noopener noreferrer"
					className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
				>
					<span>{summary?.name ?? userId}</span>
					<ExternalLink className="h-3 w-3" />
				</Link>
				<button
					type="button"
					onClick={() => onQuickSearch(userId)}
					title="이 회원 ID로 필터링"
					className="rounded border border-neutral-200 px-1 py-0.5 text-[11px] text-neutral-600 hover:bg-neutral-100"
				>
					<Search className="inline h-2.5 w-2.5" />
				</button>
			</div>
			{meta && <span className="text-xs text-neutral-600">{meta}</span>}
			<span className="font-mono text-[11px] text-neutral-400">{userId}</span>
		</div>
	);
}

function ScreenCapturesContent() {
	const searchParams = useSearchParams();
	const toast = useToast();

	const initialSearch =
		searchParams.get("search") ??
		searchParams.get("userId") ??
		searchParams.get("targetUserId") ??
		"";
	const initialFilters: Filters = {
		...EMPTY_FILTERS,
		search: initialSearch,
		screen: searchParams.get("screen") ?? "",
		platform:
			searchParams.get("platform") === "ios" ||
			searchParams.get("platform") === "android"
				? (searchParams.get("platform") as "ios" | "android")
				: "",
		minCount24h:
			searchParams.get("minCount24h") === "2" ||
			searchParams.get("minCount24h") === "3"
				? (searchParams.get("minCount24h") as "2" | "3")
				: "",
	};

	const [draftFilters, setDraftFilters] = useState<Filters>(initialFilters);
	const [filters, setFilters] = useState<Filters>(initialFilters);
	const [items, setItems] = useState<ScreenCaptureEventItem[]>([]);
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const fetchCaptures = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const params: ScreenCaptureListParams = {
				page,
				limit: LIMIT,
				search: filters.search.trim() || undefined,
				screen: filters.screen || undefined,
				platform: filters.platform || undefined,
				minCount24h: filters.minCount24h
					? Number(filters.minCount24h)
					: undefined,
				from: filters.from || undefined,
				to: filters.to || undefined,
			};
			const data = await AdminService.screenCaptures.getList(params);
			setItems(data.items);
			setTotal(data.total);
		} catch (fetchError) {
			setError(
				getAdminErrorMessage(
					fetchError,
					"화면 캡처 이력을 불러오지 못했습니다.",
				),
			);
			setItems([]);
			setTotal(0);
		} finally {
			setLoading(false);
		}
	}, [filters, page]);

	useEffect(() => {
		void fetchCaptures();
	}, [fetchCaptures]);

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		setPage(1);
		setFilters(draftFilters);
	};

	const handleReset = () => {
		setDraftFilters(EMPTY_FILTERS);
		setPage(1);
		setFilters(EMPTY_FILTERS);
	};

	const handleQuickSearch = (userId: string) => {
		const next = { ...draftFilters, search: userId };
		setDraftFilters(next);
		setPage(1);
		setFilters(next);
	};

	const handleCopyId = async (value: string) => {
		try {
			await navigator.clipboard.writeText(value);
			toast.success("ID를 복사했습니다.");
		} catch {
			toast.error("클립보드 복사에 실패했습니다.");
		}
	};

	const totalPages = Math.max(1, Math.ceil(total / LIMIT));

	return (
		<div className="p-6">
			<h2 className="text-lg font-semibold text-neutral-900">
				보호 화면 캡처 이력
			</h2>
			<p className="mt-1 mb-6 text-sm text-neutral-600">
				상대 프로필·채팅방 등 보호 화면에서 스크린샷이 감지된 기록입니다. 회원
				이름이나 ID로 캡처한 사람과 대상 상대를 양방향 추적할 수 있습니다.
			</p>

			<form
				onSubmit={handleSubmit}
				className="mb-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4"
			>
				<div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
					<TextField className="lg:col-span-2">
						<Label>통합 검색 (이름 · 회원 ID · 상대 ID · 채팅방 ID)</Label>
						<Input
							placeholder="이름 또는 UUID 입력"
							value={draftFilters.search}
							onChange={(event) =>
								setDraftFilters((current) => ({
									...current,
									search: event.target.value,
								}))
							}
						/>
					</TextField>

					<Select
						value={draftFilters.screen}
						onChange={(key) =>
							setDraftFilters((current) => ({
								...current,
								screen: String(key ?? ""),
							}))
						}
					>
						<Label>캡처 화면</Label>
						<Select.Trigger>
							<Select.Value />
							<Select.Indicator />
						</Select.Trigger>
						<Select.Popover>
							<ListBox>
								<ListBox.Item id="" textValue="전체" key="">
									전체
								</ListBox.Item>
								{SCREEN_CAPTURE_OPTIONS.map((option) => (
									<ListBox.Item
										id={option.value}
										textValue={option.label}
										key={option.value}
									>
										{option.label}
									</ListBox.Item>
								))}
							</ListBox>
						</Select.Popover>
					</Select>

					<Select
						value={draftFilters.platform}
						onChange={(key) =>
							setDraftFilters((current) => ({
								...current,
								platform: String(key ?? "") as Filters["platform"],
							}))
						}
					>
						<Label>OS</Label>
						<Select.Trigger>
							<Select.Value />
							<Select.Indicator />
						</Select.Trigger>
						<Select.Popover>
							<ListBox>
								<ListBox.Item id="" textValue="전체" key="">
									전체
								</ListBox.Item>
								<ListBox.Item id="ios" textValue="iOS" key="ios">
									iOS
								</ListBox.Item>
								<ListBox.Item id="android" textValue="Android" key="android">
									Android
								</ListBox.Item>
							</ListBox>
						</Select.Popover>
					</Select>

					<Select
						value={draftFilters.minCount24h}
						onChange={(key) =>
							setDraftFilters((current) => ({
								...current,
								minCount24h: String(key ?? "") as Filters["minCount24h"],
							}))
						}
					>
						<Label>반복 캡처 (24h)</Label>
						<Select.Trigger>
							<Select.Value />
							<Select.Indicator />
						</Select.Trigger>
						<Select.Popover>
							<ListBox>
								<ListBox.Item id="" textValue="전체" key="">
									전체
								</ListBox.Item>
								<ListBox.Item id="2" textValue="24h 2회 이상" key="2">
									24h 2회 이상
								</ListBox.Item>
								<ListBox.Item id="3" textValue="24h 3회 이상 (주의)" key="3">
									24h 3회 이상 (주의)
								</ListBox.Item>
							</ListBox>
						</Select.Popover>
					</Select>

					<div className="flex items-end gap-2">
						<Button type="submit" variant="primary" size="md">
							조회
						</Button>
						<Button
							type="button"
							variant="secondary"
							size="md"
							onPress={handleReset}
						>
							초기화
						</Button>
					</div>

					<TextField>
						<Label>시작일 (KST)</Label>
						<Input
							type="date"
							value={draftFilters.from}
							onChange={(event) =>
								setDraftFilters((current) => ({
									...current,
									from: event.target.value,
								}))
							}
						/>
					</TextField>

					<TextField>
						<Label>종료일 (KST)</Label>
						<Input
							type="date"
							value={draftFilters.to}
							onChange={(event) =>
								setDraftFilters((current) => ({
									...current,
									to: event.target.value,
								}))
							}
						/>
					</TextField>
				</div>
			</form>

			{error && (
				<Alert className="mb-4" status="danger">
					<Alert.Content>{error}</Alert.Content>
				</Alert>
			)}

			<div className="overflow-x-auto rounded-lg border border-neutral-200">
				<table className="w-full text-left text-sm [&_td]:p-3 [&_th]:p-3 [&_thead]:bg-neutral-50 [&_tr]:border-b">
					<thead>
						<tr>
							<th scope="col" className="font-semibold">
								시각 (KST)
							</th>
							<th scope="col" className="font-semibold">
								캡처한 회원
							</th>
							<th scope="col" className="font-semibold">
								캡처 화면
							</th>
							<th scope="col" className="font-semibold">
								대상 상대
							</th>
							<th scope="col" className="font-semibold">
								채팅방 ID
							</th>
							<th scope="col" className="font-semibold">
								OS · 국가
							</th>
							<th scope="col" className="font-semibold">
								24h 누적
							</th>
						</tr>
					</thead>
					<tbody>
						{loading ? (
							<tr>
								<td colSpan={7} className="py-10 text-center">
									<Spinner aria-label="불러오는 중" size="sm" />
								</td>
							</tr>
						) : items.length === 0 ? (
							<tr>
								<td colSpan={7} className="py-10 text-center text-neutral-500">
									조건에 맞는 화면 캡처 이력이 없습니다.
								</td>
							</tr>
						) : (
							items.map((item) => {
								const isHighFrequency = item.captureCount24h >= 3;
								return (
									<tr key={item.id}>
										<td className="whitespace-nowrap text-xs text-neutral-700">
											{formatKst(item.createdAt)}
										</td>
										<td>
											<UserCell
												userId={item.userId}
												summary={item.capturer}
												emptyLabel="-"
												onQuickSearch={handleQuickSearch}
											/>
										</td>
										<td>
											<div className="font-medium text-neutral-900">
												{item.screenLabel}
											</div>
											<div className="font-mono text-xs text-neutral-400">
												{item.screen}
											</div>
										</td>
										<td>
											<UserCell
												userId={item.targetUserId}
												summary={item.target}
												emptyLabel="-"
												onQuickSearch={handleQuickSearch}
											/>
										</td>
										<td>
											{item.chatRoomId ? (
												<div className="flex items-center gap-1">
													<span className="max-w-[140px] truncate font-mono text-xs text-neutral-700">
														{item.chatRoomId}
													</span>
													<button
														type="button"
														onClick={() => void handleCopyId(item.chatRoomId!)}
														title="채팅방 ID 복사"
														className="rounded p-1 text-neutral-500 hover:bg-neutral-100"
													>
														<Copy className="h-3.5 w-3.5" />
													</button>
												</div>
											) : (
												<span className="text-neutral-400">-</span>
											)}
										</td>
										<td className="whitespace-nowrap text-xs text-neutral-700">
											{formatPlatform(item.platform)} ·{" "}
											{item.country.toUpperCase()}
										</td>
										<td>
											<Chip
												size="sm"
												className={
													isHighFrequency
														? "bg-red-100 text-red-700"
														: item.captureCount24h === 2
															? "bg-orange-100 text-orange-700"
															: "bg-neutral-100 text-neutral-700"
												}
											>
												{item.captureCount24h}회{isHighFrequency ? " ⚠️" : ""}
											</Chip>
										</td>
									</tr>
								);
							})
						)}
					</tbody>
				</table>
			</div>

			<div className="mt-4 flex items-center justify-between">
				<p className="text-sm text-neutral-700">
					총 {total.toLocaleString()}건 · {page}/{totalPages}페이지
				</p>
				<div className="flex gap-2">
					<Button
						onPress={() => setPage((current) => current - 1)}
						variant="secondary"
						isDisabled={loading || page <= 1}
						size="md"
					>
						이전
					</Button>
					<Button
						onPress={() => setPage((current) => current + 1)}
						variant="secondary"
						isDisabled={loading || page >= totalPages}
						size="md"
					>
						다음
					</Button>
				</div>
			</div>
		</div>
	);
}

export default function ScreenCapturesPage() {
	return (
		<Suspense
			fallback={
				<div className="flex items-center justify-center p-10">
					<Spinner aria-label="불러오는 중" size="sm" />
				</div>
			}
		>
			<ScreenCapturesContent />
		</Suspense>
	);
}
