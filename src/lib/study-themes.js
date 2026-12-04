export const STUDY_THEMES = {
  home: {
    accent: '#D6DCFF',
    deep: '#B0BAFA',
    soft: '#1F2347',
    wash: '#161936',
    border: '#545C96',
    borderSubtle: 'rgba(130, 142, 224, 0.34)',
    ring: 'rgba(214, 220, 255, 0.42)',
    glow: 'rgba(214, 220, 255, 0.11)',
    textGlow: 'rgba(214, 220, 255, 0.28)',
  },
  reading: {
    accent: '#C9B4FF',
    deep: '#A98CFA',
    soft: '#271E4C',
    wash: '#1B1536',
    border: '#644EA3',
    borderSubtle: 'rgba(169, 140, 250, 0.38)',
    ring: 'rgba(201, 180, 255, 0.45)',
    glow: 'rgba(195, 168, 255, 0.13)',
    textGlow: 'rgba(201, 180, 255, 0.30)',
  },
  writing: {
    accent: '#7FE3FF',
    deep: '#52CBF5',
    soft: '#122D46',
    wash: '#0D2034',
    border: '#37729E',
    borderSubtle: 'rgba(127, 227, 255, 0.36)',
    ring: 'rgba(127, 227, 255, 0.44)',
    glow: 'rgba(127, 227, 255, 0.12)',
    textGlow: 'rgba(127, 227, 255, 0.30)',
  },
  meaning: {
    accent: '#FAA8D4',
    deep: '#ED7DBB',
    soft: '#3E1C37',
    wash: '#2B1328',
    border: '#8E447B',
    borderSubtle: 'rgba(250, 168, 212, 0.38)',
    ring: 'rgba(250, 168, 212, 0.44)',
    glow: 'rgba(250, 168, 212, 0.12)',
    textGlow: 'rgba(250, 168, 212, 0.30)',
  },
};

export const MEETING_THEMES = {
  all: {
    accent: '#DFD6FF',
    soft: '#2A2350',
    border: 'rgba(223, 214, 255, 0.38)',
    sheen: 'rgba(204, 184, 255, 0.18)',
  },
  9: {
    accent: '#7FE3FF',
    soft: '#122F47',
    border: 'rgba(127, 227, 255, 0.36)',
    sheen: 'rgba(127, 227, 255, 0.14)',
  },
  10: {
    accent: '#A6BEFF',
    soft: '#1C2754',
    border: 'rgba(166, 190, 255, 0.36)',
    sheen: 'rgba(166, 190, 255, 0.14)',
  },
  12: {
    accent: '#CBB4FF',
    soft: '#291F52',
    border: 'rgba(203, 180, 255, 0.36)',
    sheen: 'rgba(203, 180, 255, 0.15)',
  },
  13: {
    accent: '#E8A9F7',
    soft: '#381D4A',
    border: 'rgba(232, 169, 247, 0.36)',
    sheen: 'rgba(232, 169, 247, 0.14)',
  },
  14: {
    accent: '#FCA6CA',
    soft: '#401B32',
    border: 'rgba(252, 166, 202, 0.36)',
    sheen: 'rgba(252, 166, 202, 0.14)',
  },
};

export function themeStyle(mode) {
  const theme = STUDY_THEMES[mode] || STUDY_THEMES.home;
  return {
    '--accent': theme.accent,
    '--accent-deep': theme.deep,
    '--accent-text': theme.accent,
    '--accent-stroke': theme.deep,
    '--blue': theme.accent,
    '--accent-soft': theme.soft,
    '--accent-wash': theme.wash,
    '--accent-border': theme.border,
    '--accent-border-subtle': theme.borderSubtle,
    '--accent-ring': theme.ring,
    '--accent-glow': theme.glow,
    '--accent-text-glow': theme.textGlow,
  };
}

export function meetingStyle(tm) {
  const theme = MEETING_THEMES[tm] || MEETING_THEMES.all;
  return {
    '--tm-accent': theme.accent,
    '--tm-soft': theme.soft,
    '--tm-border': theme.border,
    '--tm-sheen': theme.sheen,
  };
}
