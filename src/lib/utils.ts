export const sanitizeIpa = (ipa: string): string => {
  if (!ipa) return '';
  return ipa.replace(/[\[\]\\.,'ˈˌ()<>{}|\- :ː阳阴]/g, '').replace(/ʁ/g, 'r').trim();
};

export const SMART_RULES = [
  { pattern: /a[nm]|e[nm]/i, ipa: 'ɑ̃', hint: "字母组合 an, am, en, em 读作鼻化元音 /ɑ̃/。" },
  { pattern: /o[nm]/i, ipa: 'ɔ̃', hint: "字母组合 on, om 读作鼻化元音 /ɔ̃/。" },
  { pattern: /ien|yen/i, ipa: 'jɛ̃', hint: "字母组合 en 在 i, y 之后读作 /ɛ̃/，形成 /jɛ̃/ (如 bien)。" },
  { pattern: /i[nm]|ai[nm]|ei[nm]|yn|ym/i, ipa: 'ɛ̃', hint: "字母组合 in, im, ain, ein, yn, ym 读作鼻化元音 /ɛ̃/。" },
  { pattern: /u[nm]/i, ipa: 'œ̃', hint: "字母组合 un, um 读作鼻化元音 /œ̃/。" },
  { pattern: /au|eau/i, ipa: 'o', hint: "字母组合 au, eau 通常读作闭口音 /o/。" },
  { pattern: /ou|où|oû/i, ipa: 'u', hint: "字母组合 ou, où, oû 读作元音 /u/。" },
  { pattern: /oi|oy/i, ipa: 'wa', hint: "字母组合 oi, oy 读作 /wa/。" },
  { pattern: /eu|œu/i, ipa: 'ø', hint: "eu, œu 在词末开音节中读作闭口音 /ø/。" },
  { pattern: /eu|œu/i, ipa: 'œ', hint: "eu, œu 在闭音节中通常读作开口音 /œ/。" },
  { pattern: /c(?=[aou])/i, ipa: 'k', hint: "字母 c 在元音 a, o, u 前读作硬音 /k/。" },
  { pattern: /c(?=[eiy])/i, ipa: 's', hint: "字母 c 在元音 e, i, y 前读作软音 /s/。" },
  { pattern: /g(?=[aou])/i, ipa: 'ɡ', hint: "字母 g 在元音 a, o, u 前读作硬音 /ɡ/。" },
  { pattern: /[aeiouy]s[aeiouy]/i, ipa: 'z', hint: "单写字母 s 位于两个元音之间时，发生浊化读作 /z/。" },
  { pattern: /ph/i, ipa: 'f', hint: "ph 读作 /f/。" },
  { pattern: /ch|sch/i, ipa: 'ʃ', hint: "ch, sch 读作 /ʃ/。" },
  { pattern: /é/i, ipa: 'e', hint: "é 读作闭口音 /e/。" },
  { pattern: /è|ê|ë/i, ipa: 'ɛ', hint: "è, ê, ë 读作开口音 /ɛ/。" },
  { pattern: /e/i, ipa: 'ə', hint: "字母 e 在单音节词末或两个辅音之间常读作 /ə/。" },
];

export const IPA_CATEGORIES = {
  vowels: ["i", "e", "ɛ", "a", "ɔ", "o", "u", "y", "ø", "œ", "ə"],
  nasals: ["ɛ̃", "ɑ̃", "ɔ̃", "œ̃"],
  semivowels: ["j", "ɥ", "w"],
  consonants: ["p", "b", "t", "d", "k", "ɡ", "f", "v", "s", "z", "ʃ", "ʒ", "m", "n", "ɲ", "l", "r"],
};

export const speakWord = (text: string): void => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const cleanText = text.replace(/\(阳\)|\(阴\)/g, '').trim();
  const u = new SpeechSynthesisUtterance(cleanText);
  u.lang = 'fr-FR';
  u.rate = 0.8;
  window.speechSynthesis.speak(u);
};

export const getSmartHint = (word: string, targetIpa: string, idx: number): string | null => {
  const targetSymbol = targetIpa[idx];
  if (!targetSymbol) return null;
  for (const rule of SMART_RULES) {
    if (rule.ipa === targetSymbol && rule.pattern.test(word)) return rule.hint;
  }
  const lastLetter = word.toLowerCase().slice(-1);
  if ("dtpsxz".includes(lastLetter) && idx >= targetIpa.length - 1)
    return `注意：法语词尾辅音字母 ${lastLetter.toUpperCase()} 通常不发音。`;
  return null;
};
