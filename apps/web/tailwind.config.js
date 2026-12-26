const tone = (name) => `rgb(var(--${name}) / <alpha-value>)`;

// .ts is included so classes defined in lib/format.ts are generated.
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    emerald: { 500: tone("up") }, rose: { 500: tone("down") },
    red: { 500: tone("crit") }, amber: { 500: tone("warn") }, sky: { 500: tone("info") },
  } } },
};
