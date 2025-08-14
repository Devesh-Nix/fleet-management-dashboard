/** @type {import('tailwindcss').Config} */
import withMT from "@material-tailwind/react/utils/withMT";

export default withMT({
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Poppins',
          'Segoe UI',
          'Tahoma',
          'Geneva',
          'Verdana',
          'sans-serif',
        ],
      },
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
