function withOpacity(variableName) {
  return ({ opacityValue }) => {
    if (opacityValue !== undefined) {
      return `rgb(var(${variableName}) / ${opacityValue})`;
    }
    return `rgb(var(${variableName}))`;
  };
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        studio: {
          bg: withOpacity('--studio-bg'),
          panel: withOpacity('--studio-panel'),
          surface: withOpacity('--studio-surface'),
          hover: withOpacity('--studio-hover'),
          active: withOpacity('--studio-active'),
          border: withOpacity('--studio-border'),
          borderSubtle: withOpacity('--studio-border-subtle'),
          text: withOpacity('--studio-text'),
          textMuted: withOpacity('--studio-text-muted'),
          textDim: withOpacity('--studio-text-dim'),
          accent: withOpacity('--studio-accent'),
          accentHover: withOpacity('--studio-accent-hover'),
        }
      },
      fontSize: {
        '2xs': ['0.75rem', { lineHeight: '1rem' }],       // 12px 标准紧凑文字
        '3xs': ['0.6875rem', { lineHeight: '0.9375rem' }], // 11px 清晰辅助标签
        '4xs': ['0.625rem', { lineHeight: '0.875rem' }],   // 10px 最小指标数字
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'PingFang SC',
          'Hiragino Sans GB',
          'Microsoft YaHei',
          'sans-serif'
        ],
        mono: ['JetBrains Mono', 'Fira Code', 'Menlo', 'Consolas', 'monospace'],
      }
    },
  },
  plugins: [],
}
