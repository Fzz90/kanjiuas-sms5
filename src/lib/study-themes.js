export const STUDY_THEMES = {
  home: {
    accent: '#BFD0EA', deep: '#9FB6D9', soft: '#243044', wash: '#1B2536', border: '#485C7A',
  },
  reading: {
    accent: '#A8C4FF', deep: '#82A6F2', soft: '#223150', wash: '#19243B', border: '#425B8C',
  },
  writing: {
    accent: '#8AE0C2', deep: '#65C9A7', soft: '#1B3A35', wash: '#152B29', border: '#3B6D62',
  },
  meaning: {
    accent: '#F2C088', deep: '#E0A362', soft: '#3B2D22', wash: '#2A201A', border: '#75563D',
  },
};

export const MEETING_THEMES = {
  all: { accent: '#C7B9FF', soft: '#2E2A4A' },
  9: { accent: '#F4A9A8', soft: '#3E262C' },
  10: { accent: '#ADBEFF', soft: '#262D4A' },
  12: { accent: '#8EDBC6', soft: '#1C3934' },
  13: { accent: '#EAB987', soft: '#3A2C21' },
  14: { accent: '#DFACCF', soft: '#372638' },
};

export function themeStyle(mode) {
  const theme = STUDY_THEMES[mode] ?? STUDY_THEMES.home;
  return {
    '--accent': theme.accent,
    '--accent-deep': theme.deep,
    '--accent-text': theme.accent,
    '--accent-stroke': theme.deep,
    '--blue': theme.accent,
    '--accent-soft': theme.soft,
    '--accent-wash': theme.wash,
    '--accent-border': theme.border,
  };
}

export function meetingStyle(tm) {
  const theme = MEETING_THEMES[tm] ?? MEETING_THEMES.all;
  return { '--tm-accent': theme.accent, '--tm-soft': theme.soft };
}
