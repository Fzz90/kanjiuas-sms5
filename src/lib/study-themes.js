export const STUDY_THEMES = {
  home: {
    accent: '#C2D5F2', deep: '#9BB7E2', soft: '#1C2840', wash: '#141E32', border: '#4A628A',
  },
  reading: {
    accent: '#A6C8FF', deep: '#82AEFA', soft: '#192B4C', wash: '#12203A', border: '#42639C',
  },
  writing: {
    accent: '#86E5C6', deep: '#5ECDA9', soft: '#133531', wash: '#0E2726', border: '#357367',
  },
  meaning: {
    accent: '#F5C484', deep: '#E3A459', soft: '#38291D', wash: '#261D16', border: '#7A593A',
  },
};

export const MEETING_THEMES = {
  all: { accent: '#CCBFFF', soft: '#2A2548' },
  9: { accent: '#F7ADA9', soft: '#3D232A' },
  10: { accent: '#B0C2FF', soft: '#222A4A' },
  12: { accent: '#8CE0C9', soft: '#183632' },
  13: { accent: '#F0BE86', soft: '#38291E' },
  14: { accent: '#E5B0D4', soft: '#362337' },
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
