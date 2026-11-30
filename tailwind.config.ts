import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    screens: {
      sm: "480px",
      md: "768px",
      lg: "1024px",
      xl: "1120px",
    },
    extend: {
      colors: {
        black: {
          DEFAULT: "var(--black)",
          2: "var(--black-2)",
          3: "var(--black-3)",
        },
        line: {
          DEFAULT: "var(--line)",
          light: "var(--line-light)",
        },
        white: {
          DEFAULT: "var(--white)",
          soft: "var(--white-soft)",
        },
        green: {
          DEFAULT: "var(--green)",
          hover: "var(--green-hover)",
          press: "var(--green-press)",
          foreground: "var(--on-green)",
        },
        "text-on-dark": "var(--text-on-dark)",
        "text-muted-on-dark": "var(--text-muted-on-dark)",
        "text-on-light": "var(--text-on-light)",
        "text-muted-on-light": "var(--text-muted-on-light)",
        error: {
          DEFAULT: "var(--error)",
          bg: "var(--error-bg)",
          light: "var(--error-on-light)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "-apple-system", "sans-serif"],
      },
      spacing: {
        "space-1": "var(--space-1)",
        "space-2": "var(--space-2)",
        "space-3": "var(--space-3)",
        "space-4": "var(--space-4)",
        "space-6": "var(--space-6)",
        "space-8": "var(--space-8)",
        "space-12": "var(--space-12)",
        "space-16": "var(--space-16)",
        "space-24": "var(--space-24)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        full: "var(--radius-full)",
      },
      boxShadow: {
        green: "var(--shadow-green)",
        dark: "var(--shadow-dark)",
      },
      transitionTimingFunction: {
        out: "var(--ease-out)",
      },
      transitionDuration: {
        fast: "var(--dur-fast)",
        base: "var(--dur-base)",
        slow: "var(--dur-slow)",
      },
      maxWidth: {
        content: "1120px",
      },
    },
  },
  plugins: [],
};

export default config;
