#!/usr/bin/env node
/**
 * ContentCompiler — Single Source of Truth (Markdown -> JSON)
 * Reads Minna no Nihongo Markdown files from the repository and emits typed JSON
 * into web/src/data/generated/.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(WEB_DIR, "..");
const OUT_DIR = path.join(WEB_DIR, "src", "data", "generated");

fs.mkdirSync(OUT_DIR, { recursive: true });

const LESSON_META = {
  1: { titleVi: "Giới thiệu bản thân & Danh từ", topic: "S は N です, も, の, tuổi" },
  2: { titleVi: "Chỉ định đồ vật & Sở hữu", topic: "これ/それ/あれ, この/その/あの, そうです/ちがいます" },
  3: { titleVi: "Địa điểm, Xuất xứ & Giá cả", topic: "ここ/そこ/あそこ, どこ/どちら, いくら" },
  4: { titleVi: "Thời gian & Động từ thể ます", topic: "Giờ phút, thứ, ます/ません/ました, に, から〜まで" },
  5: { titleVi: "Di chuyển & Ngày tháng", topic: "行きます/来ます/帰ります, へ/で/と, いつ, ngày đặc biệt" },
  6: { titleVi: "Ngoại động từ & Rủ rê", topic: "N を V, Địa điểm で V, Vませんか, Vましょう" },
  7: { titleVi: "Công cụ & Cho - Nhận", topic: "Công cụ で, あげます/もらいます, かします/かります, もう/まだ" },
  8: { titleVi: "Tính từ đuôi い và đuôi な", topic: "Phủ định tính từ, とても/あまり, どう/どんな, ～が～" },
  9: { titleVi: "Sở thích, Năng lực & Nguyên nhân", topic: "N が すき/じょうず/わかります/あります, ～から, どうして" },
  10: { titleVi: "Sự tồn tại & Vị trí không gian", topic: "あります/います, 11 từ vị trí, や...など, に vs で vs へ" },
};

// Known Lesson 8-10 i-adjectives (explicit set prevents misclassifying nouns ending in い)
const KNOWN_I_ADJECTIVES = new Set([
  "おおきい", "ちいさい", "あたらしい", "ふるい", "いい（よい）", "いい", "よい",
  "わるい", "あつい", "さむい", "つめたい", "むずかしい", "やさしい",
  "たかい", "やすい", "ひくい", "おもしろい", "おいしい", "いそがしい",
  "たのしい", "しろい", "くろい", "あかい", "あおい", "はやい", "おおい", "すくない", "ひろい", "ながい", "あかるい",
]);

function readUtf8(filePath) {
  return fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
}

function detectPartOfSpeech(kana, meaning) {
  const cleanKana = kana.replace(/［[^］]*］/g, "").trim();
  if (cleanKana.includes("［な］") || kana.includes("［な］") || kana.includes("[な]")) {
    return "adj_na";
  }
  if (KNOWN_I_ADJECTIVES.has(cleanKana) || KNOWN_I_ADJECTIVES.has(kana.trim())) {
    return "adj_i";
  }
  if (cleanKana.endsWith("ます") && !cleanKana.endsWith("ございます") && !cleanKana.endsWith("おねがいします") && !cleanKana.endsWith("ちがいます") && !cleanKana.endsWith("しつれいします") && !cleanKana.endsWith("いただきます") && !cleanKana.includes("。")) {
    return "verb_masu";
  }
  if (kana.includes("。") || kana.includes("？") || kana.includes("～")) {
    return "phrase";
  }
  if (meaning.toLowerCase().includes("phó từ")) {
    return "adverb";
  }
  return "noun";
}

function parseVocabTable(markdown, lessonId) {
  const items = [];
  const rowRegex = /^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm;
  let match;
  while ((match = rowRegex.exec(markdown)) !== null) {
    const stt = Number(match[1]);
    const kana = match[2].trim();
    const rawKanji = match[3].trim();
    const kanji = rawKanji === "(Không có)" ? "" : rawKanji;
    const meaning = match[4].trim();
    const pos = detectPartOfSpeech(kana, meaning);
    items.push({
      id: `vocab-b${lessonId}-${String(stt).padStart(2, "0")}`,
      lessonId,
      stt,
      kana,
      kanji,
      meaning,
      partOfSpeech: pos,
    });
  }
  return items;
}

function parseAllVocab() {
  const allVocab = [];

  // Lessons 1-4
  const p14 = path.join(REPO_ROOT, "01_Lessons", "Bai_01_04", "tu_vung", "dap_an_tu_vung_1_4.md");
  if (fs.existsSync(p14)) {
    const txt = readUtf8(p14);
    const sections = txt.split(/^##\s*BÀI\s*(\d+)[^\n]*$/m);
    for (let i = 1; i < sections.length; i += 2) {
      const lessonId = Number(sections[i]);
      allVocab.push(...parseVocabTable(sections[i + 1], lessonId));
    }
  }

  // Lessons 5..N dynamically discovered
  const lessonsRoot = path.join(REPO_ROOT, "01_Lessons");
  const dirs = fs.readdirSync(lessonsRoot).sort();
  for (const dir of dirs) {
    const m = dir.match(/^Bai_(\d+)$/);
    if (!m) continue;
    const lessonId = Number(m[1]);
    const ansPath = path.join(lessonsRoot, dir, "md", `dap_an_tu_vung_bai_${lessonId}.md`);
    if (fs.existsSync(ansPath)) {
      allVocab.push(...parseVocabTable(readUtf8(ansPath), lessonId));
    }
  }

  return allVocab.sort((a, b) => a.lessonId - b.lessonId || a.stt - b.stt);
}

function parseAllKanji(vocabList) {
  const kanjiPath = path.join(REPO_ROOT, "03_Kanji", "tong_hop_kanji_bai_1_den_10.md");
  if (!fs.existsSync(kanjiPath)) return [];
  const txt = readUtf8(kanjiPath);
  const sections = txt.split(/^##\s*BÀI\s*(\d+)[^\n]*$/m);
  const kanjiList = [];

  // Build quick map of vocab containing each kanji
  for (let i = 1; i < sections.length; i += 2) {
    const kanjiLesson = Number(sections[i]);
    const body = sections[i + 1];
    const rowRegex = /^\|\s*(\d+)\s*\|\s*\*\*([^*]+)\*\*\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm;
    let m;
    while ((m = rowRegex.exec(body)) !== null) {
      const stt = Number(m[1]);
      const character = m[2].trim();
      const hanVietRaw = m[3].trim();
      const onyomi = m[4].trim();
      const kunyomi = m[5].trim();
      const examplesRaw = m[6].trim();

      const hvMatch = hanVietRaw.match(/^([^(]+?)(?:\s*\((.+)\))?$/);
      const hanViet = hvMatch ? hvMatch[1].trim() : hanVietRaw;
      const meaning = hvMatch && hvMatch[2] ? hvMatch[2].trim() : "";

      const examples = examplesRaw
        .split(/<br\s*\/?>/i)
        .map((s) => s.replace(/\*\*/g, "").replace(/`/g, "").trim())
        .filter(Boolean);

      // Extract Minna lesson numbers mentioned in examples or matching vocabList
      const minnaLessonsSet = new Set();
      for (const ex of examples) {
        const bm = ex.match(/\[Bài\s*(\d+)/g);
        if (bm) {
          for (const tag of bm) {
            const num = Number(tag.replace(/\D/g, ""));
            if (num) minnaLessonsSet.add(num);
          }
        }
      }
      for (const v of vocabList) {
        if (v.kanji && v.kanji.includes(character)) {
          minnaLessonsSet.add(v.lessonId);
        }
      }

      kanjiList.push({
        id: `kanji-${String(stt).padStart(3, "0")}`,
        stt,
        kanjiLesson,
        character,
        hanViet,
        meaning,
        onyomi,
        kunyomi,
        examples,
        minnaLessons: Array.from(minnaLessonsSet).sort((a, b) => a - b),
      });
    }
  }
  return kanjiList.sort((a, b) => a.stt - b.stt);
}

function parseGrammarLessons(vocabList) {
  const lessonsMap = new Map();

  // Extract Lessons 1-4 grammar from on_tap_tong_hop_minna_bai_1_den_5.md
  const reviewPath = path.join(REPO_ROOT, "02_Review_And_Anki", "on_tap_tong_hop_minna_bai_1_den_5.md");
  if (fs.existsSync(reviewPath)) {
    const txt = readUtf8(reviewPath);
    for (let id = 1; id <= 4; id++) {
      const startRe = new RegExp(`^##\\s*${id}\\.\\s*NGỮ PHÁP BÀI ${id}[^\\n]*$`, "m");
      const nextRe = new RegExp(`^##\\s*${id + 1}\\.\\s*NGỮ PHÁP BÀI ${id + 1}[^\\n]*$`, "m");
      const sm = startRe.exec(txt);
      const nm = nextRe.exec(txt);
      if (sm) {
        const raw = txt.slice(sm.index, nm ? nm.index : undefined).trim();
        const meta = LESSON_META[id] || { titleVi: `Bài ${id}`, topic: "" };
        lessonsMap.set(id, {
          id,
          titleJp: `第${id}課`,
          titleVi: meta.titleVi,
          topic: meta.topic,
          grammarMarkdown: raw,
          vocabCount: vocabList.filter((v) => v.lessonId === id).length,
          hasExercises: false,
        });
      }
    }
  }

  // Extract Lessons 5..N from 01_Lessons/Bai_XX/md/ly_thuyet_ngu_phap_bai_X.md
  const lessonsRoot = path.join(REPO_ROOT, "01_Lessons");
  const dirs = fs.readdirSync(lessonsRoot).sort();
  for (const dir of dirs) {
    const m = dir.match(/^Bai_(\d+)$/);
    if (!m) continue;
    const id = Number(m[1]);
    const gPath = path.join(lessonsRoot, dir, "md", `ly_thuyet_ngu_phap_bai_${id}.md`);
    if (fs.existsSync(gPath)) {
      const meta = LESSON_META[id] || { titleVi: `Bài ${id}`, topic: "" };
      lessonsMap.set(id, {
        id,
        titleJp: `第${id}課`,
        titleVi: meta.titleVi,
        topic: meta.topic,
        grammarMarkdown: readUtf8(gPath),
        vocabCount: vocabList.filter((v) => v.lessonId === id).length,
        hasExercises: false,
      });
    }
  }

  return Array.from(lessonsMap.values()).sort((a, b) => a.id - b.id);
}

function splitNumberedItems(sectionBody) {
  const lines = sectionBody.split("\n");
  const items = [];
  let current = null;
  for (const line of lines) {
    const m = line.match(/^(\d+)\.\s+(.*)$/);
    if (m) {
      if (current) items.push(current);
      current = { num: Number(m[1]), text: m[2].trim() };
    } else if (current && line.trim() && !line.trim().startsWith("---") && !line.trim().startsWith("*")) {
      current.text += "\n" + line.trim();
    }
  }
  if (current) items.push(current);
  return items;
}

function parseAnswerMap(ansBody) {
  const map = new Map();
  if (!ansBody) return map;

  // Table format (MCQ answers): | **1** | **C** | Explanation |
  const tableRe = /^\|\s*\*?\*?(\d+)\*?\*?\s*\|\s*\*?\*?([A-D])\*?\*?\s*\|\s*([^|]+?)\s*\|$/gm;
  let tm;
  while ((tm = tableRe.exec(ansBody)) !== null) {
    map.set(Number(tm[1]), { answer: tm[2].trim(), explanation: tm[3].trim() });
  }
  if (map.size > 0) return map;

  // Numbered format: 1. **ans** *(explanation)*  OR  1. plain answer
  const lines = ansBody.split("\n");
  for (const line of lines) {
    const m = line.match(/^(\d+)\.\s+(.*)$/);
    if (!m) continue;
    const num = Number(m[1]);
    const rest = m[2].trim();
    const expMatch = rest.match(/^(.*?)\s*\*\((.+)\)\*\s*$/);
    if (expMatch) {
      const cleanAns = expMatch[1].replace(/\*\*/g, "").trim();
      map.set(num, { answer: cleanAns, explanation: expMatch[2].trim() });
    } else {
      map.set(num, { answer: rest.replace(/\*\*/g, "").trim(), explanation: "" });
    }
  }
  return map;
}

function parseLessonExercises(lessonId, md) {
  const splitParts = md.split(/^#\s+ĐÁP ÁN[^\n]*$/m);
  const promptHalf = splitParts[0] || "";
  const answerHalf = splitParts[1] || "";

  // Split prompt sections by ## PHẦN k:
  const pSections = promptHalf.split(/^##\s+PHẦN\s+(\d+):\s*(.+)$/m);
  // Split answer sections by ## ĐÁP ÁN PHẦN k
  const aSectionsRaw = answerHalf.split(/^##\s+ĐÁP ÁN PHẦN\s+(\d+)[^\n]*$/m);
  const answerSectionByNum = new Map();
  for (let i = 1; i < aSectionsRaw.length; i += 2) {
    answerSectionByNum.set(Number(aSectionsRaw[i]), aSectionsRaw[i + 1] || "");
  }

  const sections = [];

  for (let i = 1; i < pSections.length; i += 3) {
    const secNum = Number(pSections[i]);
    const secTitle = pSections[i + 1].trim();
    const secBody = (pSections[i + 2] || "").trim();
    const ansBody = (answerSectionByNum.get(secNum) || "").trim();

    // Extract instruction italic line(s) at top
    const instrMatch = secBody.match(/^\*([^*]+)\*/);
    const instruction = instrMatch ? instrMatch[1].trim() : "";

    const questions = [];
    let kind = "self_check";

    // 1. Multiple choice (**Câu k:**)
    if (/\*\*Câu\s+\d+:\*\*/.test(secBody)) {
      kind = "multiple_choice";
      const ansMap = parseAnswerMap(ansBody);
      const qBlocks = secBody.split(/\*\*Câu\s+(\d+):\*\*/);
      for (let j = 1; j < qBlocks.length; j += 2) {
        const qNum = Number(qBlocks[j]);
        const block = qBlocks[j + 1].trim();
        const blockLines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const prompt = blockLines[0] || "";
        const options = [];
        for (const bl of blockLines.slice(1)) {
          const om = bl.match(/^([A-D])\.\s+(.+)$/);
          if (om) options.push({ key: om[1], text: om[2].trim() });
        }
        const ans = ansMap.get(qNum) || { answer: "", explanation: "" };
        questions.push({
          id: `ex-b${lessonId}-s${secNum}-q${qNum}`,
          num: qNum,
          kind: "multiple_choice",
          prompt,
          options,
          answer: ans.answer,
          explanation: ans.explanation,
        });
      }
    }
    // 2. Word Order / Scramble (contains backtick tokens separated by /)
    else if (/`[^`]+`\s*\/\s*`[^`]+`/.test(secBody)) {
      kind = "word_order";
      const ansMap = parseAnswerMap(ansBody);
      const numbered = splitNumberedItems(secBody);
      for (const item of numbered) {
        const tokens = Array.from(item.text.matchAll(/`([^`]+)`/g)).map((m) => m[1].trim());
        if (tokens.length === 0) continue;
        const ans = ansMap.get(item.num) || { answer: "", explanation: "" };
        questions.push({
          id: `ex-b${lessonId}-s${secNum}-q${item.num}`,
          num: item.num,
          kind: "word_order",
          prompt: "Sắp xếp các cụm từ thành câu hoàn chỉnh",
          tokens,
          answer: ans.answer,
          explanation: ans.explanation,
        });
      }
    }
    // 3. Fill in the blank (contains (   ) or (          ) or (　　　　　　))
    else if (/\(\s+\)/.test(secBody) && !secBody.includes("### BÀI ĐỌC")) {
      kind = "fill_blank";
      const ansMap = parseAnswerMap(ansBody);
      const numbered = splitNumberedItems(secBody);
      for (const item of numbered) {
        const cleanPrompt = item.text.replace(/\s*$\s*/g, "").trim();
        const blankMatches = cleanPrompt.match(/\(\s+\)/g) || [];
        if (blankMatches.length === 0) continue;
        const ans = ansMap.get(item.num) || { answer: "", explanation: "" };
        // Split multi-blank answers by "/" when count matches blanks
        let blanksAnswers = [ans.answer];
        if (blankMatches.length > 1) {
          const splitBySlash = ans.answer.split("/").map((s) => s.trim());
          if (splitBySlash.length === blankMatches.length) {
            blanksAnswers = splitBySlash;
          }
        }
        questions.push({
          id: `ex-b${lessonId}-s${secNum}-q${item.num}`,
          num: item.num,
          kind: "fill_blank",
          prompt: cleanPrompt,
          blankCount: blankMatches.length,
          answers: blanksAnswers,
          answer: ans.answer,
          explanation: ans.explanation,
        });
      }
    }
    // 4. Reading comprehension or self-check (translation / rewrite / questions)
    else {
      kind = "self_check";
      if (secBody.includes("### BÀI ĐỌC")) {
        // Keep full reading passage + questions as clean markdown self-check cards
        questions.push({
          id: `ex-b${lessonId}-s${secNum}-q1`,
          num: 1,
          kind: "self_check",
          prompt: secBody.replace(/^\*[^*]+\*\s*/, "").trim(),
          answer: ansBody,
          explanation: "",
          isMarkdownBlock: true,
        });
      } else {
        const ansMap = parseAnswerMap(ansBody);
        const numbered = splitNumberedItems(secBody);
        for (const item of numbered) {
          const cleaned = item.text.split("$\\rightarrow$")[0].trim();
          const ans = ansMap.get(item.num) || { answer: "", explanation: "" };
          questions.push({
            id: `ex-b${lessonId}-s${secNum}-q${item.num}`,
            num: item.num,
            kind: "self_check",
            prompt: cleaned,
            answer: ans.answer,
            explanation: ans.explanation,
          });
        }
      }
    }

    if (questions.length > 0) {
      sections.push({
        id: `b${lessonId}-s${secNum}`,
        lessonId,
        sectionNum: secNum,
        title: secTitle,
        instruction,
        kind,
        questions,
      });
    }
  }

  return sections;
}

function parseAllExercises(lessons) {
  const allSections = [];
  const lessonsRoot = path.join(REPO_ROOT, "01_Lessons");
  const dirs = fs.readdirSync(lessonsRoot).sort();

  for (const dir of dirs) {
    const m = dir.match(/^Bai_(\d+)$/);
    if (!m) continue;
    const lessonId = Number(m[1]);
    const exPath = path.join(lessonsRoot, dir, "md", `bai_tap_ngu_phap_bai_${lessonId}.md`);
    if (fs.existsSync(exPath)) {
      const secs = parseLessonExercises(lessonId, readUtf8(exPath));
      allSections.push(...secs);
      const lesson = lessons.find((l) => l.id === lessonId);
      if (lesson && secs.length > 0) {
        lesson.hasExercises = true;
      }
    }
  }
  return allSections;
}

function main() {
  const vocab = parseAllVocab();
  const kanji = parseAllKanji(vocab);
  const lessons = parseGrammarLessons(vocab);
  const exercises = parseAllExercises(lessons);

  const totalQuestions = exercises.reduce((acc, s) => acc + s.questions.length, 0);
  const manifest = {
    generatedAt: new Date().toISOString(),
    lessonCount: lessons.length,
    vocabCount: vocab.length,
    kanjiCount: kanji.length,
    exerciseSectionCount: exercises.length,
    exerciseQuestionCount: totalQuestions,
  };

  fs.writeFileSync(path.join(OUT_DIR, "vocab.json"), JSON.stringify(vocab, null, 2), "utf8");
  fs.writeFileSync(path.join(OUT_DIR, "kanji.json"), JSON.stringify(kanji, null, 2), "utf8");
  fs.writeFileSync(path.join(OUT_DIR, "lessons.json"), JSON.stringify(lessons, null, 2), "utf8");
  fs.writeFileSync(path.join(OUT_DIR, "exercises.json"), JSON.stringify(exercises, null, 2), "utf8");
  fs.writeFileSync(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

  console.log("[ContentCompiler] Sync complete:", manifest);
}

main();
