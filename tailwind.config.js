/** @type {import('tailwindcss').Config} */
export default {
	content: ["./src/**/*.{html,js,svelte,ts}"],
	theme: {
		extend: {
			borderRadius: {
				// Bumped up one step from Tailwind defaults for a rounder look
				sm: "0.25rem", // was 0.125rem
				DEFAULT: "0.375rem", // was 0.25rem
				md: "0.5rem", // was 0.375rem
				lg: "0.75rem", // was 0.5rem
				xl: "1rem", // was 0.75rem
				"2xl": "1.5rem", // was 1rem
			},
		},
	},
	plugins: [],
};
