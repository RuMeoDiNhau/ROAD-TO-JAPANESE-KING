"use client";

import Link from "next/link";
import React from "react";
import { ArrowRight } from "lucide-react";
import { Keycap } from "@/components/ui/Keycap";

const DAILY_STEPS = [
  {
    step: "01",
    title: "Ôn thẻ SRS đến hạn (10–15 phút)",
    detail:
      "Mở Ôn tập SRS đầu tiên mỗi ngày để giải quyết thẻ đúng thời điểm vàng. Nếu muốn luyện phản xạ nói/nhớ ngược, bấm nút đảo chiều Việt → Nhật.",
    href: "/review",
    cta: "Mở Ôn tập SRS",
  },
  {
    step: "02",
    title: "Dọn sạch Kho câu sai (3–5 phút)",
    detail:
      "Mọi câu từng làm sai trong bài tập sẽ tự động gom về đây. Trả lời đúng lại câu nào thì câu đó tự rút khỏi hàng đợi.",
    href: "/mistakes",
    cta: "Mở Kho câu sai",
  },
  {
    step: "03",
    title: "Học bài mới & Nạp từ vào SRS (10–15 phút)",
    detail:
      "Đọc lý thuyết ngữ pháp, bấm đưa từ vựng mới của bài vào hàng đợi SRS (hoặc xóa những từ bạn đã thuộc sẵn), rồi làm Bài tập tương tác.",
    href: "/lessons",
    cta: "Mở Bài học",
  },
  {
    step: "04",
    title: "Luyện phản xạ Chia thể / Minigames (5 phút)",
    detail:
      "Khóa phạm vi theo mốc bài trong Lộ trình để luyện chia thể lịch sự, tính từ い/な hoặc đổi gió bằng Mix & Match / Đoán âm Kana mà không làm hỏng lịch SRS.",
    href: "/conjugation",
    cta: "Mở Chia thể",
  },
];

const SHORTCUTS = [
  { keys: ["Space"], action: "Lật thẻ Flashcard để xem đáp án" },
  { keys: ["1"], action: "Chấm Quên (Again) — đưa thẻ vào hàng đợi ôn lại ngay cuối phiên" },
  { keys: ["2"], action: "Chấm Khó (Hard) — rút ngắn chu kỳ ôn kế tiếp" },
  { keys: ["3"], action: "Chấm Tốt (Good) — tăng chu kỳ FSRS tiêu chuẩn" },
  { keys: ["4"], action: "Chấm Dễ (Easy) — giãn chu kỳ ôn dài hơn" },
  { keys: ["R"], action: "Nghe lại phát âm tiếng Nhật (TTS)" },
  { keys: ["F"], action: "Gắn / bỏ cờ hay nhầm cho thẻ hiện tại" },
  { keys: ["N"], action: "Mở khung ghi chú mẹo nhớ & gắn Tag cá nhân" },
  { keys: ["Enter"], action: "Kiểm tra đáp án (trong chế độ Gõ chữ & Chia thể)" },
];

export function GuideView() {
  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Hướng dẫn sử dụng</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Quy trình học 1 ngày chuẩn, giải thích cơ chế chấm điểm và bảng phím tắt của Minna Master
          </p>
        </div>

        <Link
          href="/roadmap"
          className="flex h-9 items-center gap-1.5 rounded-lg px-4 text-[13px] font-medium"
          style={{
            backgroundColor: "var(--btn-primary-bg)",
            color: "var(--btn-primary-text)",
          }}
        >
          <span>Thiết lập Lộ trình</span>
          <ArrowRight size={14} strokeWidth={1.5} />
        </Link>
      </div>

      {/* 1. Daily Routine */}
      <section className="space-y-3">
        <h2 className="text-[16px] font-medium">1. Chu trình học 1 ngày hiệu quả (15–30 phút)</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {DAILY_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-xl p-5"
              style={{
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <div>
                <div className="font-mono-num text-[12px]" style={{ color: "var(--accent)" }}>
                  Bước {item.step}
                </div>
                <h3 className="mt-1 text-[15px] font-medium">{item.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {item.detail}
                </p>
              </div>
              <div className="mt-4">
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1 text-[13px] font-medium"
                  style={{ color: "var(--accent)" }}
                >
                  <span>{item.cta}</span>
                  <ArrowRight size={13} strokeWidth={1.5} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Core Mechanics */}
      <section
        className="space-y-4 rounded-xl p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <h2 className="text-[16px] font-medium">2. Hiểu đúng các cơ chế thông minh</h2>
        <div className="grid grid-cols-1 gap-4 text-[13px] leading-relaxed md:grid-cols-2">
          <div className="space-y-1">
            <div className="font-medium">Thuật toán FSRS & 5 cấp độ trí nhớ</div>
            <p style={{ color: "var(--text-secondary)" }}>
              Mỗi thẻ được phân vào Cấp 1 (mới/dễ quên) đến Cấp 5 (thuộc sâu ≥ 30 ngày) dựa trên độ ổn định trí nhớ. Đừng bấm <strong>Dễ (4)</strong> nếu bạn phải suy nghĩ quá 3 giây — hãy trung thực chọn <strong>Quên (1)</strong> hoặc <strong>Khó (2)</strong> để lịch ôn chuẩn xác.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-medium">Quy tắc gần đúng (Near-Miss) tự quyết</div>
            <p style={{ color: "var(--text-secondary)" }}>
              Với câu gõ dài từ 4 ký tự trở lên bị lệch đúng 1 ký tự, app vẫn chấm <strong>Sai</strong> kèm cảnh báo vàng và nút <strong>Chấp nhận là đúng</strong> để bạn tự quyết định. Riêng trợ từ ngắn (1–3 ký tự như は, が, に, から) luôn chấm chặt, không nới lỏng.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-medium">Ký hiệu ∅ khi điền trợ từ</div>
            <p style={{ color: "var(--text-secondary)" }}>
              Trong các bài điền trợ từ có câu không cần điền gì (ví dụ trước từ chỉ thời gian không xác định như きょう, まいにち), bấm nút <strong>∅</strong> cạnh ô nhập hoặc để trống.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-medium">Tính lịch SRS vs. Luyện tự do</div>
            <p style={{ color: "var(--text-secondary)" }}>
              Ở màn Ôn tập SRS, bạn có thể chuyển sang <strong>Luyện tự do</strong> (hoặc lọc theo <em>Thẻ gắn cờ / Tag / Cấp 1–5</em>) và chơi <strong>Luyện nhanh</strong> thoải mái mà không làm sai lệch lịch ôn FSRS chính thức.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Keyboard Shortcuts */}
      <section
        className="overflow-hidden rounded-xl"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <div
          className="px-6 py-4"
          style={{ borderBottom: "1px solid var(--border-hairline)" }}
        >
          <h2 className="text-[16px] font-medium">3. Bảng phím tắt nhanh</h2>
        </div>
        <div className="divide-y" style={{ borderColor: "var(--border-hairline)" }}>
          {SHORTCUTS.map((sc) => (
            <div
              key={sc.keys.join("+")}
              className="flex items-center justify-between gap-4 px-6 py-3 text-[13px]"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <span style={{ color: "var(--text-secondary)" }}>{sc.action}</span>
              <div className="flex shrink-0 items-center gap-1">
                {sc.keys.map((k) => (
                  <Keycap key={k}>{k}</Keycap>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Data & Expansion */}
      <section
        className="space-y-3 rounded-xl p-6 text-[13px] leading-relaxed"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <h2 className="text-[16px] font-medium">4. Bảo toàn dữ liệu & Mở rộng Bài 11–50</h2>
        <ul className="list-disc space-y-2 pl-5" style={{ color: "var(--text-secondary)" }}>
          <li>
            <strong>Dữ liệu cục bộ độc lập:</strong> Bản phần mềm trên máy lưu tiến độ học trong thư mục riêng{" "}
            <code className="font-mono-num">web/.app-profile-chrome</code> nên không bị mất khi bạn xóa lịch sử Chrome thường. Tuy nhiên hãy định kỳ vào{" "}
            <Link href="/settings" className="underline" style={{ color: "var(--accent)" }}>
              Sao lưu & Anki
            </Link>{" "}
            để tải file JSON v2 dự phòng.
          </li>
          <li>
            <strong>Thêm bài học mới (Bài 11, 12...):</strong> Chỉ cần bổ sung file Markdown vào thư mục{" "}
            <code className="font-mono-num">01_Lessons/</code> theo đúng cấu trúc hiện có rồi chạy lệnh{" "}
            <code className="font-mono-num">pnpm --dir web build</code> — trình biên dịch sẽ tự động nạp từ vựng, ngữ pháp và bài tập mới vào app.
          </li>
        </ul>
      </section>
    </div>
  );
}
