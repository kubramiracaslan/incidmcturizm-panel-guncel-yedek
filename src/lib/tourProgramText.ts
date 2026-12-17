/**
 * Tur programı gün metinlerini yalnızca GÖSTERİM için parçalara ayırır.
 * Kayıtlı metin değişmez; burada yalnızca paragraf ve saat parçaları üretilir.
 */

export type ProgramTextSegment = { text: string; time: boolean };

// Büyük harf (Türkçe dahil) — önünde açılış tırnağı/parantezi olabilir —
// ya da saatle ("... alınış. 07.00'de ...").
const SENTENCE_START = /^["'“‘«(\[]*(?:\p{Lu}|(?:[01]?\d|2[0-3])[.:][0-5]\d(?!\d))/u;

// Nokta ile bitse de cümle sonu sayılmayan kısaltmalar (küçük harfle karşılaştırılır).
const ABBREVIATIONS = new Set([
  "dr", "prof", "doç", "yrd", "av", "sn", "st", "mt", "mr", "mrs", "ms", "jr", "sr",
  "vb", "vs", "örn", "bkz", "yy", "no", "nr", "cad", "sok", "mah", "bul", "ave",
  "km", "hz", "ltd", "şti", "a.ş", "ca", "approx",
]);

/** Cümlelere böler; saatlerdeki (04.00) ve kısaltmalardaki noktada bölmez. */
export function splitSentences(text: string): string[] {
  const sentences: string[] = [];
  const boundary = /([.!?…]+)(["'”’»)\]]*)(\s+)/g;
  let start = 0;
  let match: RegExpExecArray | null;
  while ((match = boundary.exec(text))) {
    const end = match.index + match[1].length + match[2].length;
    const rest = text.slice(end + match[3].length);
    if (!SENTENCE_START.test(rest)) continue;
    if (match[1] === ".") {
      const word = (text.slice(start, match.index).match(/(\S+)$/)?.[1] ?? "").replace(/^["'“‘«(\[]+/, "");
      // Sıra sayısı ("2. Gün"), tek harf kısaltma ("J. Smith") veya bilinen kısaltma.
      if (/^\d+$/.test(word) || /^\p{L}$/u.test(word) || ABBREVIATIONS.has(word.toLocaleLowerCase("tr"))) continue;
    }
    sentences.push(text.slice(start, end));
    start = end + match[3].length;
  }
  const tail = text.slice(start);
  if (tail.trim()) sentences.push(tail);
  return sentences;
}

/**
 * Metni paragraflara ayırır: önce boş satırlar ve satır sonları, sonra 3'ten
 * fazla cümleli uzun bloklar 2–3 cümlelik paragraflara bölünür.
 */
export function splitProgramParagraphs(text: string): string[] {
  const blocks = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const paragraphs: string[] = [];
  for (const block of blocks) {
    const sentences = splitSentences(block);
    if (sentences.length <= 3) {
      paragraphs.push(block);
      continue;
    }
    const groups: string[][] = [];
    let current: string[] = [];
    let length = 0;
    for (const sentence of sentences) {
      current.push(sentence);
      length += sentence.length;
      if (current.length === 3 || (current.length === 2 && length > 260)) {
        groups.push(current);
        current = [];
        length = 0;
      }
    }
    if (current.length) {
      // Tek kısa cümle kalırsa öncekine eklenir (en fazla 4 cümle).
      if (current.length === 1 && groups.length && groups[groups.length - 1].length < 4 && current[0].length < 120) {
        groups[groups.length - 1].push(current[0]);
      } else {
        groups.push(current);
      }
    }
    for (const group of groups) paragraphs.push(group.join(" "));
  }
  return paragraphs;
}

// HH.MM / HH:MM (ör. 04.00, 7:30, 19.35). Tarih (12.05.2024) ve ondalık
// (1.500) sayılar eşleşmez.
const TIME_PATTERN = /(?<![\d.:,])(?:[01]?\d|2[0-3])[.:][0-5]\d(?![\d]|[.:,]\d)/g;

/** Paragrafı saat ve düz metin parçalarına ayırır. */
export function splitTimes(paragraph: string): ProgramTextSegment[] {
  const segments: ProgramTextSegment[] = [];
  let last = 0;
  for (const match of paragraph.matchAll(TIME_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ text: paragraph.slice(last, index), time: false });
    segments.push({ text: match[0], time: true });
    last = index + match[0].length;
  }
  if (last < paragraph.length) segments.push({ text: paragraph.slice(last), time: false });
  return segments;
}

/** Büyük ilk harf yalnızca (tırnak/parantezden sonra) harfle başlayan, yeterince uzun paragrafta; rakamla başlayanda olmaz. */
export function canUseDropCap(paragraph: string): boolean {
  return paragraph.length >= 80 && /^["'“‘«(\[]?\p{L}/u.test(paragraph);
}
