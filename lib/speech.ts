// Levenshtein distance for fuzzy matching
const levenshtein = (a: string, b: string): number => {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({length: m + 1}, (_, i) =>
    Array.from({length: n + 1}, (_, j) => i === 0 ? j : j === 0 ? i : 0)
  );
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
  return dp[m][n];
};

// مطابقة الكلمات مع سماح بخطأ حرف واحد للكلمات ذات 3 حروف أو أكثر
export const wordsMatch = (spoken: string, expected: string): boolean => {
  if (spoken === expected) return true;
  if (spoken.length >= 3 && expected.length >= 2) {
    return levenshtein(spoken, expected) <= 1;
  }
  return false;
};

export const normalizeArabicText = (text: string) => {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670\u0651\u0654\u0655\u06DF\u06E2\u06E3\u06E5\u06E6\u06E8\u06EA-\u06ED\u06D6-\u06DC]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ـ/g, '')
    .replace(/[۞۩⌂۝۞]/g, '') // إزالة رموز المصحف الزخرفية
    .replace(/[^\u0600-\u06FF\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};
