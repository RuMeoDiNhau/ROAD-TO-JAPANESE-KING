# -*- coding: utf-8 -*-
"""
Script tự động tạo bài tập điền từ vựng Minna no Nihongo (Bài 1 - Bài 4).
Khuyết 1 trong 3 cột (Hiragana/Katakana, Kanji, Nghĩa tiếng Việt) để luyện viết và học thuộc.
"""

import random
import os
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Master Vocabulary Database (Bài 1 -> Bài 4)
VOCAB_DATABASE = {
    "BÀI 1": [
        ("わたし", "(Không có)", "tôi"),
        ("わたしたち", "(Không có)", "chúng tôi, chúng ta"),
        ("あなた", "(Không có)", "bạn, anh, chị, ông, bà"),
        ("あのひと", "あの人", "người kia, người đó"),
        ("あのかた", "あの方", "vị kia (cách nói lịch sự của あのひと)"),
        ("みなさん", "皆さん", "các anh chị, các ông bà, các bạn, quý vị"),
        ("～さん", "(Không có)", "anh, chị, ông, bà (hậu tố lịch sự)"),
        ("～ちゃん", "(Không có)", "(hậu tố thêm vào sau tên của trẻ em thay cho ～さん)"),
        ("～くん", "～君", "(hậu tố thêm vào sau tên của bé trai)"),
        ("～じん", "～人", "người (nước) ～"),
        ("せんせい", "先生", "thầy, cô giáo (không dùng cho nghề của mình)"),
        ("きょうし", "教師", "giáo viên (nói về nghề nghiệp của mình)"),
        ("がくせい", "学生", "học sinh, sinh viên"),
        ("かいしゃいん", "会社員", "nhân viên công ty"),
        ("しゃいん", "社員", "nhân viên công ty (dùng kèm tên công ty)"),
        ("ぎんこういん", "銀行員", "nhân viên ngân hàng"),
        ("いしゃ", "医者", "bác sĩ"),
        ("けんきゅうしゃ", "研究者", "nhà nghiên cứu"),
        ("エンジニア", "(Không có)", "kỹ sư"),
        ("だいがく", "大学", "đại học, trường đại học"),
        ("びょういん", "病院", "bệnh viện"),
        ("でんき", "電気", "điện, đèn điện"),
        ("だれ（どなた）", "誰（どなた）", "ai (vị nào)"),
        ("—さい", "—歳", "— tuổi"),
        ("なんさい（おいくつ）", "何歳", "mấy tuổi, bao nhiêu tuổi"),
        ("はい", "(Không có)", "vâng, dạ"),
        ("いいえ", "(Không có)", "không"),
        ("しつれいですが", "失礼ですが", "xin lỗi,..."),
        ("おなまえは？", "お名前は？", "Tên anh/chị là gì?"),
        ("はじめまして。", "初めまして。", "Rất vui được làm quen (chào lần đầu gặp)"),
        ("どうぞよろしく［おねがいします］。", "どうぞよろしく［お願いします］。", "Rất mong được sự giúp đỡ của anh/chị / Rất vui được làm quen"),
        ("こちらは～さんです。", "(Không có)", "Đây là anh/chị/ông/bà ～"),
        ("～からきました。", "～から来ました。", "(Tôi) đến từ ～"),
        ("アメリカ", "(Không có)", "Mỹ"),
        ("イギリス", "(Không có)", "Anh"),
        ("インド", "(Không có)", "Ấn Độ"),
        ("インドネシア", "(Không có)", "Indonesia"),
        ("かんこく", "韓国", "Hàn Quốc"),
        ("タイ", "(Không có)", "Thái Lan"),
        ("ちゅうごく", "中国", "Trung Quốc"),
        ("ドイツ", "(Không có)", "Đức"),
        ("にほん", "日本", "Nhật Bản"),
        ("フランス", "(Không có)", "Pháp"),
        ("ブラジル", "(Không có)", "Braxin"),
    ],
    "BÀI 2": [
        ("これ", "(Không có)", "cái này, đây (gần người nói)"),
        ("それ", "(Không có)", "cái đó, đó (gần người nghe)"),
        ("あれ", "(Không có)", "cái kia, kia (xa cả hai người)"),
        ("この～", "(Không có)", "～ này"),
        ("その～", "(Không có)", "～ đó"),
        ("あの～", "(Không có)", "～ kia"),
        ("ほん", "本", "sách"),
        ("じしょ", "辞書", "từ điển"),
        ("ざっし", "雑誌", "tạp chí"),
        ("しんぶん", "新聞", "báo"),
        ("ノート", "(Không có)", "vở"),
        ("てちょう", "手帳", "sổ tay"),
        ("めいし", "名刺", "danh thiếp"),
        ("カード", "(Không có)", "thẻ, cạc"),
        ("テレホンカード", "(Không có)", "thẻ điện thoại"),
        ("えんぴつ", "鉛筆", "bút chì"),
        ("ボールペン", "(Không có)", "bút bi"),
        ("シャープペンシル", "(Không có)", "bút chì kim, bút chì bấm"),
        ("かぎ", "(Không có)", "chìa khóa"),
        ("とけい", "時計", "đồng hồ"),
        ("かさ", "傘", "ô, dù"),
        ("かばん", "(Không có)", "cặp sách, túi xách"),
        ("［カセット］テープ", "(Không có)", "băng [cát-sét]"),
        ("テープレコーダー", "(Không có)", "máy ghi âm"),
        ("テレビ", "(Không có)", "ti vi"),
        ("ラジオ", "(Không có)", "radio"),
        ("カメラ", "(Không có)", "máy ảnh, camera"),
        ("コンピューター", "(Không có)", "máy vi tính"),
        ("じどうしゃ", "自動車", "ô tô, xe hơi"),
        ("つくえ", "机", "cái bàn"),
        ("いす", "(Không có)", "cái ghế"),
        ("チョコレート", "(Không có)", "sô-cô-la"),
        ("コーヒー", "(Không có)", "cà phê"),
        ("えいご", "英語", "tiếng Anh"),
        ("にほんご", "日本語", "tiếng Nhật"),
        ("～ご", "～語", "tiếng ～, ngôn ngữ ～"),
        ("なん", "何", "cái gì"),
        ("そう", "(Không có)", "đúng vậy, phải"),
        ("ちがいます。", "違います。", "Không phải. / Sai rồi."),
        ("そうですか。", "(Không có)", "Thế à. / Vậy à."),
        ("あのう", "(Không có)", "à, ờ (ngập ngừng khi nói)"),
        ("ほんのきもちです。", "ほんの気持ちです。", "Chỉ là chút lòng thành thôi."),
        ("どうぞ。", "(Không có)", "Xin mời."),
        ("どうも", "(Không có)", "cảm ơn (ngắn gọn)"),
        ("どうもありがとうございます。", "(Không có)", "Xin cảm ơn nhiều."),
        ("これからおせわになります。", "これからお世話になります。", "Từ nay rất mong nhận được sự giúp đỡ của anh/chị."),
        ("こちらこそ［よろしく］。", "(Không có)", "Chính tôi mới phải nói câu đó (mong nhận được sự giúp đỡ)."),
    ],
    "BÀI 3": [
        ("ここ", "(Không có)", "chỗ này, đây (gần người nói)"),
        ("そこ", "(Không có)", "chỗ đó, đó (gần người nghe)"),
        ("あそこ", "(Không có)", "chỗ kia, kia (xa cả hai người)"),
        ("どこ", "(Không có)", "chỗ nào, đâu"),
        ("こちら", "(Không có)", "phía này, đằng này, hướng này (lịch sự của ここ)"),
        ("そちら", "(Không có)", "phía đó, đằng đó, chỗ đó (lịch sự của そこ)"),
        ("あちら", "(Không có)", "phía kia, đằng kia (lịch sự của あそこ)"),
        ("どちら", "(Không có)", "phía nào, đằng nào, chỗ nào (lịch sự của どこ)"),
        ("きょうしつ", "教室", "lớp học, phòng học"),
        ("しょくどう", "食堂", "nhà ăn"),
        ("じむしょ", "事務所", "văn phòng, phòng làm việc"),
        ("かいぎしつ", "会議室", "phòng họp"),
        ("うけつけ", "受付", "bộ phận tiếp tân, phòng thường trực"),
        ("ロビー", "(Không có)", "sảnh, tiền sảnh, hành lang chờ"),
        ("へや", "部屋", "căn phòng"),
        ("トイレ（おてあらい）", "（お手洗い）", "nhà vệ sinh, phòng vệ sinh, toa-lét"),
        ("かいだん", "階段", "cầu thang bộ"),
        ("エレベーター", "(Không có)", "thang máy"),
        ("エスカレーター", "(Không có)", "thang cuốn"),
        ("［お］くに", "［お］国", "đất nước (của anh/chị)"),
        ("かいしゃ", "会社", "công ty"),
        ("うち", "(Không có)", "nhà"),
        ("でんわ", "電話", "máy điện thoại, điện thoại"),
        ("くつ", "靴", "giầy"),
        ("ネクタイ", "(Không có)", "cà vạt"),
        ("ワイン", "(Không có)", "rượu vang"),
        ("たばこ", "(Không có)", "thuốc lá"),
        ("うりば", "売り場", "quầy bán (trong một bách hóa)"),
        ("ちか", "地下", "tầng hầm, dưới mặt đất"),
        ("—かい（—がい）", "—階", "— tầng"),
        ("なんがい", "何階", "tầng mấy"),
        ("—えん", "—円", "— yên"),
        ("いくら", "(Không có)", "bao nhiêu tiền"),
        ("ひゃく", "百", "trăm"),
        ("せん", "千", "nghìn"),
        ("まん", "万", "vạn (mười nghìn)"),
        ("すみません", "(Không có)", "Xin lỗi."),
        ("～でございます。", "(Không có)", "là (thể lịch sự của ～です)"),
        ("［～を］みせてください。", "［～を］見せてください。", "Cho tôi xem [～]."),
        ("じゃ", "(Không có)", "thế thì, vậy thì"),
        ("［～を］ください。", "(Không có)", "Cho tôi [～]."),
        ("しんおおさか", "新大阪", "tên một nhà ga ở Osaka"),
        ("イタリア", "(Không có)", "Ý"),
        ("スイス", "(Không có)", "Thụy Sĩ"),
    ],
    "BÀI 4": [
        ("おきます", "起きます", "dậy, thức dậy"),
        ("ねます", "寝ます", "ngủ, đi ngủ"),
        ("はたらきます", "働きます", "làm việc"),
        ("やすみます", "休みます", "nghỉ, nghỉ ngơi"),
        ("べんきょうします", "勉強します", "học"),
        ("おわります", "終わります", "xong, kết thúc, hết"),
        ("デパート", "(Không có)", "bách hóa"),
        ("ぎんこう", "銀行", "ngân hàng"),
        ("ゆうびんきょく", "郵便局", "bưu điện"),
        ("としょかん", "図書館", "thư viện"),
        ("びじゅつかん", "美術館", "bảo tàng mỹ thuật"),
        ("いま", "今", "bây giờ"),
        ("—じ", "—時", "— giờ"),
        ("—ふん（—ぷん）", "—分", "— phút"),
        ("はん", "半", "rưỡi, nửa"),
        ("なんじ", "何時", "mấy giờ"),
        ("なんぷん", "何分", "mấy phút"),
        ("ごぜん", "午前", "trước mười hai giờ trưa, sáng"),
        ("ごご", "午後", "sau mười hai giờ trưa, chiều"),
        ("あさ", "朝", "buổi sáng, sáng"),
        ("ひる", "昼", "buổi trưa, trưa"),
        ("ばん（よる）", "晩（夜）", "buổi tối, đêm"),
        ("おととい", "(Không có)", "hôm kia"),
        ("きのう", "(Không có)", "hôm qua"),
        ("きょう", "(Không có)", "hôm nay"),
        ("あした", "(Không có)", "ngày mai"),
        ("あさって", "(Không có)", "ngày kia"),
        ("けさ", "(Không có)", "sáng nay"),
        ("こんばん", "今晩", "tối nay"),
        ("やすみ", "休み", "nghỉ, nghỉ phép, ngày nghỉ"),
        ("ひるやすみ", "昼休み", "nghỉ trưa"),
        ("まいあさ", "毎朝", "hàng sáng, mỗi sáng"),
        ("まいばん", "毎晩", "hàng tối, mỗi tối"),
        ("まいにち", "毎日", "hàng ngày, mỗi ngày"),
        ("げつようび", "月曜日", "thứ hai"),
        ("かようび", "火曜日", "thứ ba"),
        ("すいようび", "水曜日", "thứ tư"),
        ("もくようび", "木曜日", "thứ năm"),
        ("きんようび", "金曜日", "thứ sáu"),
        ("どようび", "土曜日", "thứ bảy"),
        ("にちようび", "日曜日", "chủ nhật"),
        ("なんようび", "何曜日", "thứ mấy"),
        ("ばんごう", "番号", "số (điện thoại, phòng...)"),
        ("なんばん", "何番", "số bao nhiêu, số mấy"),
        ("～から", "(Không có)", "từ ～"),
        ("～まで", "(Không có)", "đến ～"),
        ("～と～", "(Không có)", "～ và ～ (dùng để nối hai danh từ)"),
        ("そちら", "(Không có)", "nơi đó, bên đó"),
        ("たいへんですね。", "大変ですね。", "Anh/Chị vất vả quá."),
        ("えーと", "(Không có)", "ừm, à (từ đệm khi đang suy nghĩ)"),
        ("おねがいします。", "お願いします。", "Nhờ anh/chị. / Xin vui lòng giúp đỡ."),
        ("かしこまりました。", "(Không có)", "Tôi hiểu rồi ạ. / Vâng, được rồi ạ."),
        ("おといあわせのばんごう", "お問い合わせの番号", "số điện thoại bạn muốn hỏi"),
        ("どうもありがとうございました。", "(Không có)", "Xin cám ơn ông/bà."),
        ("ニューヨーク", "(Không có)", "New York"),
        ("ペキン", "(Không có)", "Bắc Kinh"),
        ("ロンドン", "(Không có)", "Luân Đôn (London)"),
        ("バンコク", "(Không có)", "Băng Cốc"),
        ("ロサンゼルス", "(Không có)", "Los Angeles"),
    ]
}

BLANK_PLACEHOLDER = "[ .................... ]"

def mask_random_column(kana, kanji, meaning, rng=None):
    """
    Khuyết 1 trong 3 cột ngẫu nhiên.
    Lưu ý: Nếu Kanji là '(Không có)', chỉ khuyết Kana (cột 0) hoặc Nghĩa (cột 2).
    """
    if rng is None:
        rng = random
    
    if kanji == "(Không có)":
        target = rng.choice([0, 2])
    else:
        target = rng.choice([0, 1, 2])
        
    k = BLANK_PLACEHOLDER if target == 0 else kana
    j = BLANK_PLACEHOLDER if target == 1 else kanji
    m = BLANK_PLACEHOLDER if target == 2 else meaning
    return k, j, m

def format_table(rows):
    lines = [
        "| STT | Chữ Hiragana / Katakana | Chữ Hán (Kanji) | Nghĩa tiếng Việt |",
        "| :---: | :--- | :--- | :--- |"
    ]
    for idx, (kana, kanji, meaning) in enumerate(rows, 1):
        lines.append(f"| {idx} | {kana} | {kanji} | {meaning} |")
    return "\n".join(lines)

def generate_master_reference_md():
    """Tạo file đáp án chuẩn 100% không khuyết cột nào."""
    content = [
        "# ĐÁP ÁN TRA CỨU TỪ VỰNG MINNA NO NIHONGO (BÀI 1 - BÀI 4)",
        "",
        "> [!TIP]",
        "> Đây là bảng tổng hợp đáp án đầy đủ 100% cả 3 cột từ vựng Bài 1 đến Bài 4. Bạn có thể dùng file này để đối chiếu sau khi tự làm bài tập điền từ.",
        ""
    ]
    total_words = 0
    for lesson, words in VOCAB_DATABASE.items():
        total_words += len(words)
        content.append(f"## {lesson} ({len(words)} từ)")
        content.append("")
        content.append(format_table(words))
        content.append("")
        content.append("---")
        content.append("")
    
    content.append(f"**Tổng số từ vựng: {total_words} từ.** Chúc bạn học tốt!")
    return "\n".join(content)

def generate_quiz_md(seed=42):
    """
    Tạo file bài tập Markdown đồ sộ với nhiều vòng luyện tập phong phú.
    """
    rng = random.Random(seed)
    content = [
        "# BÀI TẬP ĐIỀN TỪ VỰNG TOÀN DIỆN (BÀI 1 - BÀI 4)",
        "## Luyện tập thuộc lòng - Siêu nhiều bài tập chép chính tả",
        "",
        "### Hướng dẫn làm bài:",
        "1. Hãy điền chữ còn thiếu vào các chỗ trống `[ .................... ]`.",
        "2. Những ô có chữ `(Không có)` là những từ trong sách dùng Hiragana/Katakana nguyên bản, bạn không cần điền chữ Hán vào ô đó.",
        "3. File bài tập này được chia thành **6 Vòng luyện tập đa dạng (Gần 1000 câu bài tập)** từ cơ bản đến nâng cao để bạn chép mỏi tay và thuộc nằm lòng 100% từ vựng Bài 1 đến Bài 4!",
        "",
        "> [!NOTE]",
        "> Sau khi làm xong, bạn có thể đối chiếu với file `dap_an_tu_vung_1_4.md`.",
        "",
        "---",
        ""
    ]

    # VÒNG 1: ÔN TẬP TỪNG BÀI (KHUYẾT NGẪU NHIÊN 1 TRONG 3 CỘT)
    content.append("# VÒNG 1: ÔN TẬP THEO TỪNG BÀI (Khuyết ngẫu nhiên 1 trong 3 cột)")
    content.append("*Mỗi từ sẽ được giấu ngẫu nhiên cột Cách đọc Kana, Chữ Hán Kanji hoặc Nghĩa Tiếng Việt theo thứ tự chuẩn trong sách.*")
    content.append("")

    for lesson, words in VOCAB_DATABASE.items():
        content.append(f"## {lesson} - VÒNG 1 ({len(words)} câu)")
        content.append("")
        masked_rows = []
        for kana, kanji, meaning in words:
            masked_rows.append(mask_random_column(kana, kanji, meaning, rng))
        content.append(format_table(masked_rows))
        content.append("")
        content.append("---")
        content.append("")

    # VÒNG 2: THỬ THÁCH VIẾT KANA (CÁCH ĐỌC)
    content.append("# VÒNG 2: THỬ THÁCH NHỚ CÁCH ĐỌC (Khuyết 100% cột Hiragana / Katakana)")
    content.append("*Đã cho sẵn Kanji và Nghĩa Tiếng Việt. Bạn hãy viết lại toàn bộ chữ Hiragana / Katakana chính xác.*")
    content.append("")

    for lesson, words in VOCAB_DATABASE.items():
        content.append(f"## {lesson} - VÒNG 2 (Viết Hiragana/Katakana)")
        content.append("")
        masked_rows = []
        for kana, kanji, meaning in words:
            masked_rows.append((BLANK_PLACEHOLDER, kanji, meaning))
        content.append(format_table(masked_rows))
        content.append("")
        content.append("---")
        content.append("")

    # VÒNG 3: THỬ THÁCH CHỮ HÁN (KANJI)
    content.append("# VÒNG 3: THỬ THÁCH HÁN TỰ KANJI (Khuyết 100% cột Chữ Hán)")
    content.append("*Đã cho sẵn Hiragana và Nghĩa Tiếng Việt. Bạn hãy nhớ và viết lại chữ Hán (Kanji) tương ứng (những từ `(Không có)` được giữ nguyên).*")
    content.append("")

    for lesson, words in VOCAB_DATABASE.items():
        content.append(f"## {lesson} - VÒNG 3 (Viết Chữ Hán Kanji)")
        content.append("")
        masked_rows = []
        for kana, kanji, meaning in words:
            if kanji != "(Không có)":
                masked_rows.append((kana, BLANK_PLACEHOLDER, meaning))
            else:
                masked_rows.append((kana, "(Không có)", meaning))
        content.append(format_table(masked_rows))
        content.append("")
        content.append("---")
        content.append("")

    # VÒNG 4: THỬ THÁCH DỊCH NGHĨA TIẾNG VIỆT
    content.append("# VÒNG 4: THỬ THÁCH PHẢN XẠ NGHĨA (Khuyết 100% cột Nghĩa Tiếng Việt)")
    content.append("*Đã cho sẵn Hiragana và Kanji. Bạn hãy dịch nghĩa tiếng Việt của từ ra chỗ trống.*")
    content.append("")

    for lesson, words in VOCAB_DATABASE.items():
        content.append(f"## {lesson} - VÒNG 4 (Dịch Nghĩa Tiếng Việt)")
        content.append("")
        masked_rows = []
        for kana, kanji, meaning in words:
            masked_rows.append((kana, kanji, BLANK_PLACEHOLDER))
        content.append(format_table(masked_rows))
        content.append("")
        content.append("---")
        content.append("")

    # VÒNG 5: SIÊU THỬ THÁCH TỔNG HỢP XÁO TRỘN ĐỢT 1
    content.append("# VÒNG 5: SIÊU THỬ THÁCH XÁO TRỘN TỔNG HỢP (SHUFFLE ROUND 1)")
    content.append("*Toàn bộ 194 từ của cả 4 bài được trộn ngẫu nhiên hoàn toàn và khuyết ngẫu nhiên 1 trong 3 cột. Thử thách phản xạ đỉnh cao!*")
    content.append("")

    all_words = []
    for lesson, words in VOCAB_DATABASE.items():
        for w in words:
            all_words.append((lesson, w[0], w[1], w[2]))

    shuffled_words_1 = list(all_words)
    rng.shuffle(shuffled_words_1)

    masked_rows_5 = []
    for lesson, kana, kanji, meaning in shuffled_words_1:
        mk, mj, mm = mask_random_column(kana, kanji, meaning, rng)
        # Thêm ghi chú bài học nhỏ ở cột nghĩa hoặc hiển thị rõ
        masked_rows_5.append((mk, mj, f"{mm} *({lesson})*"))

    content.append(format_table(masked_rows_5))
    content.append("")
    content.append("---")
    content.append("")

    # VÒNG 6: SIÊU THỬ THÁCH TỔNG HỢP XÁO TRỘN ĐỢT 2
    content.append("# VÒNG 6: SIÊU THỬ THÁCH XÁO TRỘN TỔNG HỢP (SHUFFLE ROUND 2)")
    content.append("*Lần xáo trộn thứ 2 với thứ tự và vị trí khuyết hoàn toàn mới. Hoàn thành vòng này là bạn đã đạt cảnh giới 'thuộc làu làu' Bài 1-4!*")
    content.append("")

    shuffled_words_2 = list(all_words)
    rng.shuffle(shuffled_words_2)

    masked_rows_6 = []
    for lesson, kana, kanji, meaning in shuffled_words_2:
        mk, mj, mm = mask_random_column(kana, kanji, meaning, rng)
        masked_rows_6.append((mk, mj, f"{mm} *({lesson})*"))

    content.append(format_table(masked_rows_6))
    content.append("")
    content.append("---")
    content.append("")
    content.append("## Chúc mừng bạn đã hoàn thành bộ bài tập ôn luyện từ vựng siêu cấp Bài 1 - Bài 4! 🌸")

    return "\n".join(content)

if __name__ == "__main__":
    current_dir = os.path.dirname(os.path.abspath(__file__))
    # CHANGED: Point output to 01_Lessons/Bai_01_04/tu_vung after folder reorganization
    output_dir = os.path.abspath(os.path.join(current_dir, "..", "01_Lessons", "Bai_01_04", "tu_vung"))
    os.makedirs(output_dir, exist_ok=True)
    
    # 1. Tạo file đáp án đầy đủ
    ref_content = generate_master_reference_md()
    ref_file = os.path.join(output_dir, "dap_an_tu_vung_1_4.md")
    with open(ref_file, "w", encoding="utf-8") as f:
        f.write(ref_content)
    print(f"Đã tạo file đáp án chuẩn: {ref_file}")

    # 2. Tạo file bài tập siêu nhiều (6 vòng, gần 1000 câu)
    seed = random.randint(1, 999999) if len(sys.argv) > 1 and sys.argv[1] == "--random" else 2026
    quiz_content = generate_quiz_md(seed=seed)
    quiz_file = os.path.join(output_dir, "bai_tap_dien_tu_vung_1_4_sieu_nhieu.md")
    with open(quiz_file, "w", encoding="utf-8") as f:
        f.write(quiz_content)
    print(f"Đã tạo file bài tập luyện tập siêu nhiều: {quiz_file}")
