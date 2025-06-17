/** @type {import('tailwindcss').Config} */
const withMT = require("@material-tailwind/react/utils/withMT");

module.exports = withMT({
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'trip-scheduled': '#3B82F6', // Blue
        'trip-ongoing': '#10B981', // Green
        'trip-delay': '#EF4444', // Red
        'trip-successful': '#06B6D4', // Light Blue (Cyan)
        'trip-cancelled': '#F97316', // Orange
      },
    },
  },
  plugins: [],
});
