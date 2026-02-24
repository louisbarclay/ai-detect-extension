// vite.config.ts
import { defineConfig, type Plugin } from "vite";
import webExtension from "vite-plugin-web-extension";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import {
	readFileSync,
	writeFileSync,
	mkdirSync,
	renameSync,
	rmSync,
	existsSync,
} from "node:fs";
import { join, dirname } from "node:path";

function cleanExtensionPaths(): Plugin {
	return {
		name: "clean-extension-paths",
		apply: "build",
		enforce: "post",

		// Fix underscore-prefixed filenames (Chrome disallows them)
		generateBundle(_, bundle) {
			const renames: Record<string, string> = {};

			for (const key of Object.keys(bundle)) {
				const file = bundle[key];
				if (file.fileName.includes("/_") || file.fileName.startsWith("_")) {
					const newName = file.fileName.replace(/(^|\/)_/g, "$1");
					renames[file.fileName] = newName;
					file.fileName = newName;
					bundle[newName] = file;
					delete bundle[key];
				}
			}

			for (const file of Object.values(bundle)) {
				if (file.type === "asset" && typeof file.source === "string") {
					let source = file.source;
					for (const [oldName, newName] of Object.entries(renames)) {
						source = source.replaceAll(oldName, newName);
					}
					file.source = source;
				} else if (file.type === "chunk") {
					let code = file.code;
					for (const [oldName, newName] of Object.entries(renames)) {
						code = code.replaceAll(oldName, newName);
					}
					file.code = code;
				}
			}
		},

		// Move HTML files to clean paths after everything is written
		// e.g. dist/src/start/start.html → dist/start/index.html
		closeBundle() {
			const dist = "dist";
			const manifestPath = join(dist, "manifest.json");
			if (!existsSync(manifestPath)) return;

			const moves = [
				["src/start/start.html", "start/index.html"],
				["src/hub/hub.html", "hub/index.html"],
			];

			for (const [from, to] of moves) {
				const fromPath = join(dist, from);
				const toPath = join(dist, to);
				if (existsSync(fromPath)) {
					mkdirSync(dirname(toPath), { recursive: true });
					renameSync(fromPath, toPath);
				}
			}

			const manifest = readFileSync(manifestPath, "utf-8");
			writeFileSync(manifestPath, manifest);
		},
	};
}

export default defineConfig({
	plugins: [
		svelte(),
		cleanExtensionPaths(),
		webExtension({
			additionalInputs: [
				"src/start/start.html",
				"src/hub/hub.html",
				"src/content/tiktok.ts",
				"src/content/google-takeout.ts",
			],
		}),
	],
	build: {
		minify: true,
		sourcemap: false,
	},
});
