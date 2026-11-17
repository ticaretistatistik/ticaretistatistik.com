import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
    "./docs/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'sans-serif'],
        serif: ['var(--font-fraunces)', 'serif'],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        border: "hsl(var(--border))",
        card: "hsl(var(--card))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        brand: {
          accent: {
            DEFAULT: "hsl(var(--brand-accent))",
            foreground: "hsl(var(--brand-accent-foreground))",
          },
          ink: "hsl(var(--brand-ink))",
          light: "hsl(var(--brand-light))",
          navy: "hsl(var(--brand-navy))",
          mid: "hsl(var(--brand-mid))",
          tint: "hsl(var(--brand-tint))",
        }
      },
      keyframes: {
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(calc(-100% - var(--gap)))" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "none" },
        },
        "bar-grow": {
          from: { transform: "scaleY(0)" },
          to: { transform: "scaleY(1)" },
        },
        draw: {
          from: { strokeDashoffset: "1" },
          to: { strokeDashoffset: "0" },
        },
        "fade-in": {
          from: { opacity: "0" },
        },
        "dash-flow": {
          to: { strokeDashoffset: "-24" },
        },
        "dialog-in": {
          from: { opacity: "0", transform: "scale(0.97) translateY(8px)" },
          to: { opacity: "1", transform: "none" },
        },
        heartbeat: {
          "0%, 60%, 100%": { transform: "scale(1)" },
          "15%": { transform: "scale(1.25)" },
          "30%": { transform: "scale(1)" },
          "45%": { transform: "scale(1.15)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      animation: {
        marquee: "marquee var(--duration, 40s) linear infinite",
        "fade-up": "fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both",
        "bar-grow": "bar-grow 0.9s cubic-bezier(0.22, 1, 0.36, 1) both",
        draw: "draw 1.8s cubic-bezier(0.65, 0, 0.35, 1) both",
        float: "float 6s ease-in-out infinite",
        "fade-in": "fade-in 0.9s ease-out both",
        heartbeat: "heartbeat 1.4s ease-in-out infinite",
        "dialog-in": "dialog-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both",
        "dash-flow": "dash-flow 1.6s linear infinite",
      },
      typography: (theme: any) => ({
        DEFAULT: {
          css: {
            '--tw-prose-body': theme('colors.zinc[700]'),
            '--tw-prose-headings': theme('colors.brand.ink'),
            '--tw-prose-links': theme('colors.brand.accent.DEFAULT'),
            '--tw-prose-code': theme('colors.brand.ink'),
            '--tw-prose-pre-bg': theme('colors.zinc[900]'),
            '--tw-prose-pre-code': theme('colors.zinc[100]'),
            h1: { fontFamily: theme('fontFamily.sans')[0], fontWeight: '700' },
            h2: { fontFamily: theme('fontFamily.sans')[0], fontWeight: '600' },
            h3: { fontFamily: theme('fontFamily.sans')[0], fontWeight: '600' },
            h4: { fontFamily: theme('fontFamily.sans')[0], fontWeight: '600' },
            // Eklentinin satır içi koda ve alıntılara eklediği tırnak işaretlerini kaldır
            'code::before': { content: 'none' },
            'code::after': { content: 'none' },
            'blockquote p:first-of-type::before': { content: 'none' },
            'blockquote p:last-of-type::after': { content: 'none' },
            ':not(pre) > code': {
              backgroundColor: 'hsl(var(--muted))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '0.375rem',
              padding: '0.1em 0.35em',
              fontWeight: '500',
            },
          },
        },
      }),
    },
  },
  plugins: [
    require("@tailwindcss/typography"),
  ],
};
export default config;
