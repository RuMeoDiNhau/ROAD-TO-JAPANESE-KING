# TÀI LIỆU ĐẶC TẢ SẢN PHẨM (PRODUCT SPECIFICATION)

**Tên dự án:** Minna Master (Tên tạm thời)\
**Loại sản phẩm:** Web App / Windows Desktop App học tiếng Nhật chuyên sâu theo giáo trình *Minna no Nihongo* (Sơ cấp I & II - Bài 1 đến Bài 50)\
**Phiên bản tài liệu:** 1.2 (Cập nhật Wave 1 + Wave 2, Phân hệ Lộ trình học tập & Hướng dẫn sử dụng)

---

## 1. Tổng quan & Mục tiêu sản phẩm

### 1.1. Bối cảnh & Vấn đề

Đa số các ứng dụng *Minna no Nihongo* hiện nay chỉ dừng ở mức số hóa sách giáo khoa (hiển thị chữ tĩnh và file nghe), thiếu tính tương tác, không có hệ thống ôn tập thông minh (SRS) và thiếu môi trường thực hành phản xạ (chia thể, đọc hiểu, hội thoại) bám sát đúng phạm vi kiến thức người học đang có.

### 1.2. Mục tiêu sản phẩm

* Chuyển đổi trải nghiệm học *Minna no Nihongo* từ thụ động (đọc/chép) sang **chủ động tương tác (Active Recall)**.
* **Khóa phạm vi kiến thức (Scoped Learning):** Mọi bài tập luyện chia thể, đọc hiểu và hội thoại AI đều tự động giới hạn trong phạm vi từ Bài 1 đến Bài $N$ mà người dùng đã học.
* Giúp người học tự tin chinh phục trình độ JLPT N5 (Bài 1–25) và N4 (Bài 26–50).

### 1.3. Đối tượng người dùng

* Người mới bắt đầu tự học tiếng Nhật theo giáo trình *Minna no Nihongo*.
* Học viên tại các trung tâm tiếng Nhật cần công cụ hỗ trợ học từ vựng, làm bài tập Renshuu/Mondai và ôn tập hàng ngày.

---

## 2. Cấu trúc luồng bài học (Lesson Flow)

Hệ thống chia làm 2 cấp độ lớn: **Sơ cấp I (Bài 1–25)** và **Sơ cấp II (Bài 26–50)**. Mỗi bài học được thiết kế theo một luồng khép kín với thanh tiến độ (Checklist):

1. **Từ vựng (Kotoba) & Kanji theo bài:** Nạp từ mới và chữ Hán xuất hiện trong bài.
2. **Ngữ pháp (Bunpou):** Nắm cấu trúc, sắc thái và cảnh báo lỗi sai thường gặp.
3. **Mẫu câu & Ví dụ (Bunkei & Reibun):** Đọc hiểu ngữ cảnh cơ bản.
4. **Luyện tập tương tác (Renshuu A, B, C):** Thực hành ghép câu, điền trợ từ, chia thể.
5. **Hội thoại (Kaiwa):** Luyện nghe, Shadowing và đóng vai.
6. **Bài tập tổng hợp (Mondai):** Kiểm tra toàn diện kiến thức của bài.
7. **Thực hành mở rộng với AI:** Đọc đoạn văn khóa phạm vi & Roleplay theo chủ đề bài.

---

## 3. Chi tiết yêu cầu chức năng (Functional Requirements)

### 3.1. Phân hệ Từ vựng & Kanji

* **Hiển thị thông minh:** Mỗi từ vựng bao gồm: Kana, Kanji, âm Hán Việt, nghĩa tiếng Việt, từ loại (Động từ nhóm I/II/III, Tính từ い/な, Danh từ, Trợ từ...), Audio phát âm chuẩn.
* **Tùy chỉnh hiển thị (Global Toggle):** Nút gạt bật/tắt nhanh *Furigana*, *Romaji* và *Nghĩa tiếng Việt* trên toàn bộ giao diện học.
* **Chế độ học Active Recall:**
  * *Flashcard:* Lật thẻ đánh giá mức độ nhớ (Quên / Khó / Tốt / Dễ); hỗ trợ **đảo chiều mặt thẻ ngay khi ôn** (`Nhật → Việt` ↔ `Việt → Nhật`) và **Auto-play TTS có chỉnh độ trễ** (`Tắt / 0s / 0.5s / 1s`).
  * *Typing (Gõ chữ):* Hiện nghĩa tiếng Việt $\rightarrow$ yêu cầu gõ đúng tiếng Nhật (tự động chuyển đổi Romaji sang Hiragana/Katakana).
  * *Nghe chọn nghĩa / Ghép cặp / Minigames đổi gió:* **Mix & Match** (ghép cặp tính giờ) và **Kanji/Vocab Reading Hangman** (đoán từng chữ kana, 5 mạng) tách biệt hoàn toàn khỏi lịch SRS để luyện phản xạ không phá lịch ôn.
* **Ghi chú cá nhân, Gắn cờ & Tag tự do:** Cho phép người dùng gắn cờ (`Flagged`), thêm ghi chú mẹo nhớ (`Note`) và gắn `Tags` trên từng từ vựng/Kanji, từ đó tạo nhanh phiên ôn tập riêng theo cờ hoặc tag.
* **Bóc tách Kanji theo bài:** Tự động hiển thị danh sách chữ Kanji có mặt trong bài học đó, kèm bộ thủ, câu chuyện gợi nhớ và **khung tập viết tay (Canvas)** có lưới chữ thập, mẫu chữ mờ bật/tắt được và hoàn tác nét để luyện trí nhớ cơ bắp.
* **Mini-tools cho nhóm từ khó:** Công cụ luyện phản xạ riêng cho số đếm (giờ, phút, ngày tháng, đếm người/vật/tầng có biến âm) và đại từ chỉ định (*ko-so-a-do*).

### 3.2. Phân hệ Ngữ pháp & Renshuu A, B, C

* **Trình bày ngữ pháp:** Công thức trực quan (màu sắc phân biệt trợ từ, động từ, danh từ), giải thích ngắn gọn, kèm thẻ **Cảnh báo lỗi sai kinh điển** đặc thù của bài.
* **Renshuu A & B tương tác:**
  * Dạng bài *Kéo-thả (Drag & Drop)* sắp xếp thành phần câu.
  * Dạng bài *Điền trợ từ* (は, が, を, に, で, へ...).
  * Dạng bài *Chia dạng từ* trong ngoặc cho đúng ngữ cảnh.
* **Bản đồ ngữ pháp (Grammar Cheat Sheet):** Trang tra cứu nhanh toàn bộ mẫu câu đã mở khóa, hỗ trợ tìm kiếm theo từ khóa tiếng Việt (ví dụ: tìm "phải làm" $\rightarrow$ trả về mẫu `～なければなりません` ở Bài 17).

### 3.3. Công cụ Luyện chia thể theo mốc bài (Conjugation Drill)

* Cho phép người dùng chọn phạm vi bài học (ví dụ: *Từ Bài 1 đến Bài 19*).
* Hệ thống chỉ lấy các động từ/tính từ nằm trong phạm vi đó và chỉ kiểm tra các thể đã được học:
  * *Bài 4–13:* Hiện tại/Quá khứ, Khẳng định/Phủ định (Lịch sự).
  * *Bài 14:* Thể Te (`て`).
  * *Bài 17:* Thể Nai (`ない`).
  * *Bài 18:* Thể Từ điển (`辞書形`).
  * *Bài 19:* Thể Ta (`た`).
  * *Bài 20+:* Thể Thông thường, Khả năng, Bị động, Sai khiến, Ý chí, Mệnh lệnh...

### 3.4. Phân hệ Hội thoại (Kaiwa), Nghe hiểu & Mondai

* **Roleplay Kaiwa:** Cho phép tắt tiếng của 1 nhân vật bất kỳ trong đoạn hội thoại để người dùng tự đọc thoại của nhân vật đó.
* **Trình phát Audio thông minh:** Chỉnh tốc độ phát ($0.75\times$, $1.0\times$, $1.25\times$), lặp lại 1 câu (Loop) để luyện Shadowing.
* **Transcript tương tác:** Mặc định ẩn lời thoại khi làm bài nghe Mondai; khi bật lên, người dùng bấm vào câu nào sẽ phát đúng đoạn audio câu đó và chạm vào từ bất kỳ để xem nghĩa (Popup Dictionary).
* **Mondai chấm điểm tự động & Quy tắc Near-Miss tự quyết:** Chấm điểm ngay lập tức các bài tập điền từ, trắc nghiệm, ghép câu kèm giải thích chi tiết. Với câu trả lời gõ dài ($\ge 4$ ký tự chuẩn hóa, **không áp dụng cho trợ từ 1–2 ký tự**) sai đúng 1 ký tự (`Levenshtein distance = 1`), hệ thống mặc định **chấm Sai**, hiển thị cảnh báo *"Gần đúng (sai 1 ký tự)"* kèm nút **"Chấp nhận là đúng"** để **người học tự quyết định** (tránh tự lừa mình khi sai trường âm hoặc trợ từ).
* **Kho câu sai (Mistakes Queue):** Tự động gom toàn bộ các câu từng làm sai qua các bài tập vào một hàng đợi luyện lại riêng; khi người học trả lời đúng lại câu đó, câu hỏi được tự động rút khỏi kho lỗi sai.

### 3.5. Phân hệ AI "Khóa phạm vi" (Scoped AI Features)

* **AI Scoped Reading (Đọc hiểu theo tiến độ):** Người dùng chọn mốc bài đang học (Bài $1 \rightarrow N$). AI sinh ra một đoạn văn/mẩu chuyện ngắn (100–200 chữ) **chỉ sử dụng từ vựng và ngữ pháp từ Bài 1 đến Bài $N$**, kèm câu hỏi đọc hiểu và nút giải thích ngữ pháp từng câu.
* **AI Roleplay theo chủ đề bài:** Đóng vai giao tiếp (Text hoặc Voice) theo đúng tình huống của từng bài (ví dụ: Bài 3 hỏi mua đồ, Bài 6 rủ đi ăn, Bài 14 hỏi đường). AI được cấu hình prompt để chỉ phản hồi ở mức độ từ vựng tương ứng.
* **AI Sửa câu tự đặt:** Tại mỗi mẫu ngữ pháp, người dùng tự đặt 1–2 câu tiếng Nhật; AI kiểm tra lỗi chia thể, trợ từ và đề xuất cách nói tự nhiên hơn.

### 3.6. Hệ thống Ôn tập (SRS), Fukushuu & Gamification

* **Thuật toán SRS (FSRS):** Tự động lên lịch ôn tập cho các từ vựng và Kanji mà người dùng đã học; ưu tiên đẩy tần suất xuất hiện cho các mục hay làm sai (Ghost Reviews), đo **thời gian phản xạ (`durationMs`)** trên từng lượt ôn, và trực quan hóa bằng **Biểu đồ 5 cấp độ trí nhớ (Cấp 1–5)** kèm **Thời điểm vàng** (số thẻ đến hạn ngay / sắp đến hạn).
* **Phản hồi âm thanh vi mô (Micro-Audio SFX):** Âm thanh nhẹ tổng hợp qua Web Audio API (lật thẻ, trả lời đúng/sai, hoàn thành phiên) — mặc định tắt và bật/tắt tự do trong Cài đặt.
* **Bài tổng ôn (Fukushuu):** Tự động mở khóa bài kiểm tra tổng hợp sau mỗi 3–5 bài (bám sát cấu trúc sách *Minna*).
* **Export Anki & Backup/Restore v2:** Cho phép xuất danh sách từ vựng ra file `.csv` và sao lưu/khôi phục nguyên tử toàn bộ tiến độ (`srsCards`, `reviewLogs`, `quizAttempts`, `dailyActivity`, `studyNotes`, `mistakeQueue`) dưới dạng JSON (tương thích ngược v1).
* **Gamification:** Chuỗi ngày học (Streak), biểu đồ nhiệt (Heatmap) theo dõi tần suất học, thống kê số từ/Kanji đã thuộc và thanh tiến độ chinh phục N5/N4.

### 3.7. Phân hệ Thiết lập Lộ trình Học tập (`/roadmap`) & Hướng dẫn Sử dụng (`/guide`)

* **Lộ trình cá nhân hóa theo Preset + Tự thiết lập:**
  * Cung cấp 3 mức độ mặc định thiết kế sẵn: **Nhẹ nhàng** (15 lượt SRS / 5 từ mới / 7 ngày/bài), **Tiêu chuẩn** (30 lượt / 10 từ mới / 4 ngày/bài), **Tăng tốc** (60 lượt / 20 từ mới / 2 ngày/bài).
  * Cho phép người học tự chỉnh trực tiếp từng thông số (*Bài đang học*, *Mốc bài mục tiêu*, *Lượt ôn SRS/ngày*, *Từ mới/ngày*, *Số ngày/bài*, *Ngày đích tùy chọn*) — tự động chuyển sang chế độ **Tự chỉnh (`custom`)**.
  * Đồng bộ mốc *Bài đang học* làm phạm vi mặc định cho phòng **Chia thể** và **Luyện nhanh (Minigames)**.
  * Đo tiến độ từng bài hoàn toàn tự động từ dữ liệu thực trong IndexedDB (60% Từ vựng SRS + 40% Bài tập tương tác, kèm số câu sai còn tồn), dự báo ngày hoàn thành và đề xuất **Bước tiếp theo ưu tiên nhất ngay lúc này (Next Best Action)** ngay trên Dashboard và trang Lộ trình.
* **Hướng dẫn sử dụng (`/guide`):**
  * Trình bày ngắn gọn theo dạng tác vụ: chu trình học 1 ngày chuẩn (15–30 phút) có link mở thẳng, giải thích cơ chế FSRS / 5 cấp độ / Near-miss tự quyết / `∅`, bảng phím tắt đầy đủ (`Space`, `1`–`4`, `R`, `F`, `N`, `Enter`), hướng dẫn sao lưu JSON và mở rộng Bài 11–50.

---

## 4. Lộ trình phát triển (Release Roadmap)

| Giai đoạn | Phạm vi tính năng | Mục tiêu |
| :--- | :--- | :--- |
| **Giai đoạn 1 (MVP)** | • Quản lý tài khoản & Tiến độ 50 bài<br>• Từ vựng (Flashcard, Typing, Audio) + SRS<br>• Ngữ pháp + Bài tập Renshuu A/B tương tác<br>• Luyện chia thể lọc theo số bài<br>• Streak & Thống kê cơ bản | Ra mắt sản phẩm giải quyết đúng nhu cầu học và ôn tập cốt lõi hàng ngày. |
| **Giai đoạn 2 (Mở rộng)** | • Bóc tách Kanji + Luyện viết tay (Canvas)<br>• Kaiwa Roleplay + Mondai chấm điểm tự động<br>• Bài tổng ôn Fukushuu + Grammar Cheat Sheet<br>• Popup Dictionary + Export Anki | Hoàn thiện toàn bộ trải nghiệm thay thế sách giáo khoa giấy. |
| **Giai đoạn 3 (AI & Tối ưu)** | • AI Scoped Reading (Sinh bài đọc khóa phạm vi)<br>• AI Roleplay hội thoại theo chủ đề bài<br>• AI Sửa câu tự đặt<br>• Chế độ Offline & Đồng bộ đa nền tảng | Tạo lợi thế cạnh tranh khác biệt và tối ưu hóa tỷ lệ giữ chân người dùng (Retention). |

---

## 5. Thiết kế Cơ sở dữ liệu cốt lõi (Core Data Model)

Dưới đây là cấu trúc các bảng chính (phù hợp với PostgreSQL / Supabase):

```text
1. lessons (Bài học)
   - id (PK, 1..50)
   - level (N5 / N4)
   - title_jp, title_vi
   - topic_summary

2. vocabularies (Từ vựng)
   - id (PK)
   - lesson_id (FK -> lessons.id)
   - word_kana, word_kanji, romaji
   - han_viet, meaning_vi
   - part_of_speech (verb_1, verb_2, verb_3, adj_i, adj_na, noun, particle...)
   - audio_url

3. kanjis (Chữ Hán)
   - id (PK)
   - character, han_viet, onyomi, kunyomi
   - strokes_count, stroke_order_svg
   - mnemonic_vi

4. lesson_kanjis (Bảng trung gian Bài học - Kanji)
   - lesson_id (FK), kanji_id (FK)

5. grammars (Ngữ pháp)
   - id (PK)
   - lesson_id (FK -> lessons.id)
   - pattern_jp, meaning_vi
   - explanation_md, common_mistakes_md
   - examples_json (Mảng các câu ví dụ có Furigana & Audio)

6. exercises (Bài tập Renshuu / Mondai / Fukushuu)
   - id (PK)
   - lesson_id (FK)
   - section_type (renshuu_a, renshuu_b, mondai, fukushuu)
   - question_type (drag_drop, fill_blank, multiple_choice, listening)
   - content_json (Đề bài, đáp án đúng, giải thích, audio_url)

7. user_srs_progress (Tiến độ ôn tập SRS)
   - id (PK)
   - user_id (FK)
   - item_type (vocab, kanji, grammar)
   - item_id
   - stability, difficulty, scheduled_days, reps, lapses
   - next_review_at (Timestamp)
   - mistake_count (Dùng cho Ghost Reviews)

8. study_notes (Ghi chú cá nhân, Gắn cờ & Tag — IndexedDB v2)
   - card_id (PK)
   - note (Ghi chú / mẹo nhớ)
   - flagged (Boolean)
   - tags (String[])
   - updated_at (Timestamp)

9. mistake_queue (Kho câu làm sai cần luyện lại — IndexedDB v2)
   - question_id (PK)
   - lesson_id, section_id
   - wrong_count, last_wrong_at
```

---

## 6. Yêu cầu Phi chức năng & Gợi ý Tech Stack

### 6.1. Yêu cầu Phi chức năng (Non-Functional Requirements)

* **Hiệu năng:** Thời gian phản hồi khi lật thẻ Flashcard và phát Audio $< 200\text{ms}$ (cần preload audio của câu tiếp theo).
* **Hiển thị tiếng Nhật:** Bắt buộc hỗ trợ chuẩn thẻ `<ruby>` cho Furigana và sử dụng font chữ tiếng Nhật rõ nét (như *Noto Sans JP*, *M PLUS Rounded 1c*).
* **Đa nền tảng (Responsive):** Giao diện Web App tối ưu tốt cho cả Desktop (ưu tiên thao tác gõ phím nhanh) và Mobile (ưu tiên thao tác chạm, vuốt).

### 6.2. Gợi ý Tech Stack

* **Frontend (Web):** Next.js (React) + Tailwind CSS + Framer Motion (hiệu ứng lật thẻ, kéo-thả).
* **Mobile (nếu làm app):** React Native (Expo) hoặc Flutter để dùng chung codebase cho iOS/Android.
* **Backend & Database:** Supabase (PostgreSQL + Auth + Storage cho file Audio) hoặc Node.js (NestJS) + PostgreSQL.
* **AI Integration:** Gemini API (tối ưu chi phí và hỗ trợ tiếng Nhật rất tốt cho các tác vụ sinh bài đọc khóa phạm vi và sửa lỗi ngữ pháp).
* **Thuật toán SRS:** Thư viện mã nguồn mở `ts-fsrs` (TypeScript).