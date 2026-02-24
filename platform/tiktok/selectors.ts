/**
 * TikTok "Download Your Data" page element selectors.
 * URL: https://www.tiktok.com/setting/download-your-data
 *
 * TikTok uses `data-test-id` attributes extensively, making selectors very
 * robust across languages and UI redesigns. Fallbacks use structural attributes
 * (name, value, role, type) that are also language-independent.
 */

// ─── Selector infrastructure ────────────────────────────────────────────────

export interface ElementSelector {
	/** Most robust CSS selector (language-independent) */
	primary: string;
	/** Fallbacks in descending order of robustness */
	fallbacks: string[];
	/** What this selector targets */
	description: string;
}

/** Try primary selector, then each fallback in order. */
export function querySelector(
	root: Document | Element,
	selector: ElementSelector,
): Element | null {
	const el = root.querySelector(selector.primary);
	if (el) return el;
	for (const fb of selector.fallbacks) {
		const found = root.querySelector(fb);
		if (found) return found;
	}
	return null;
}

/** Try primary selector, then each fallback in order. Returns first non-empty result. */
export function querySelectorAll(
	root: Document | Element,
	selector: ElementSelector,
): Element[] {
	let els = root.querySelectorAll(selector.primary);
	if (els.length > 0) return Array.from(els);
	for (const fb of selector.fallbacks) {
		els = root.querySelectorAll(fb);
		if (els.length > 0) return Array.from(els);
	}
	return [];
}

// ─── Page title ─────────────────────────────────────────────────────────────

export const pageTitle: ElementSelector = {
	primary: '[data-test-id="dyd-title"]',
	fallbacks: [],
	description: 'Main page title container ("Download TikTok data")',
};

// ─── Tabs: Request vs Download ──────────────────────────────────────────────

export const requestDataTab: ElementSelector = {
	primary: '[data-test-id="dyd-option-req"]',
	fallbacks: [
		'button[data-list-item-value="Request"]',
		'[role="tab"][aria-controls$="-panel-Request"]',
	],
	description: 'Tab to switch to the "Request data" view',
};

export const downloadDataTab: ElementSelector = {
	primary: '[data-test-id="dyd-option-dyd"]',
	fallbacks: [
		'button[data-list-item-value="Download"]',
		'[role="tab"][aria-controls$="-panel-Download"]',
	],
	description: 'Tab to switch to the "Download data" view',
};

/** The active tab panel for "Request data" */
export const requestDataPanel: ElementSelector = {
	primary: '[role="tabpanel"][id$="-panel-Request"]',
	fallbacks: [],
	description: 'The visible panel when "Request data" tab is selected',
};

/** The active tab panel for "Download data" */
export const downloadDataPanel: ElementSelector = {
	primary: '[role="tabpanel"][id$="-panel-Download"]',
	fallbacks: [],
	description: 'The visible panel when "Download data" tab is selected',
};

// ─── File format selection (radio buttons) ──────────────────────────────────

export const formatTxtRadio: ElementSelector = {
	primary: '[data-test-id="dyd-txt-radio"]',
	fallbacks: [
		'input[type="radio"][name="format"][value="txt"]',
		'.TUXRadioStandalone-input[value="txt"]',
	],
	description: "Radio button to select TXT export format",
};

export const formatJsonRadio: ElementSelector = {
	primary: '[data-test-id="dyd-json-radio"]',
	fallbacks: [
		'input[type="radio"][name="format"][value="json"]',
		'.TUXRadioStandalone-input[value="json"]',
	],
	description: "Radio button to select JSON export format",
};

// ─── Select/Deselect all data types ─────────────────────────────────────────

export const selectAllClearButton: ElementSelector = {
	primary: '[data-test-id="dyd-selectall-clear-button-1"]',
	fallbacks: [
		// Structural: only borderless primary TUXButton in the data section
		'.TUXButton--borderless.TUXButton--primary[type="button"]',
	],
	description:
		'Toggles between "Select all" and "Deselect all" for data types. ' +
		"Check the button label text to know current state.",
};

export const numberSelectedIndicator: ElementSelector = {
	primary: '[data-test-id="dyd-number-selected-1"]',
	fallbacks: [],
	description: 'Shows "N/M selected" count for data types',
};

// ─── Data type checkboxes ───────────────────────────────────────────────────
//
// The numeric suffix in data-test-id is TikTok's internal ID per data category.
// These IDs have been stable but could shift if TikTok adds/removes categories.
//
// For dynamic discovery, use `allDataTypeCheckboxes` to get all checkboxes,
// then pair each with its adjacent name label via `allDataTypeNameLabels` or
// by walking the DOM (the name span is a sibling within the same flex row).

/** Matches ALL data type checkboxes at once */
export const allDataTypeCheckboxes: ElementSelector = {
	primary: 'input[type="checkbox"][name="data_type"]',
	fallbacks: ['.TUXCheckboxStandalone-input[name="data_type"]'],
	description: "All data type checkboxes (use querySelectorAll)",
};

/** Matches ALL data type name labels at once */
export const allDataTypeNameLabels: ElementSelector = {
	primary: '[data-test-id^="dyd-datatype-name-"]',
	fallbacks: [],
	description: "All data type name labels (use querySelectorAll)",
};

/**
 * Find a specific data type checkbox by its visible label text.
 * Language-dependent but avoids relying on numeric test IDs.
 *
 * Walks all name labels, matches by text content, then finds the paired
 * checkbox in the same row container.
 */
export function findCheckboxByLabelText(
	root: Document | Element,
	labelText: string,
): HTMLInputElement | null {
	const labels = querySelectorAll(root, allDataTypeNameLabels);
	for (const label of labels) {
		if (label.textContent?.trim() === labelText) {
			// The checkbox is in the same flex row parent
			const row = label.closest(".flex.flex-row");
			if (row) {
				return row.querySelector<HTMLInputElement>(
					'input[type="checkbox"][name="data_type"]',
				);
			}
		}
	}
	return null;
}

/**
 * Get all checkbox–label pairs dynamically.
 * Returns an array of { checkbox, label, name } objects.
 */
export function getAllDataTypeEntries(root: Document | Element): Array<{
	checkbox: HTMLInputElement;
	label: Element;
	name: string;
}> {
	const checkboxes = querySelectorAll(root, allDataTypeCheckboxes);
	const entries: Array<{
		checkbox: HTMLInputElement;
		label: Element;
		name: string;
	}> = [];

	for (const cb of checkboxes) {
		const row = cb.closest(".flex.flex-row");
		if (!row) continue;
		const label = row.querySelector('[data-test-id^="dyd-datatype-name-"]');
		if (!label) continue;
		entries.push({
			checkbox: cb as HTMLInputElement,
			label,
			name: label.textContent?.trim() ?? "",
		});
	}
	return entries;
}

/** Known data type checkboxes by test ID (as observed). */
export const dataTypeCheckboxById = {
	comments: '[data-test-id="dyd-datatype-checkbox-9"]',
	directMessages: '[data-test-id="dyd-datatype-checkbox-5"]',
	incomeWallet: '[data-test-id="dyd-datatype-checkbox-11"]',
	likesAndFavourites: '[data-test-id="dyd-datatype-checkbox-8"]',
	locationReviews: '[data-test-id="dyd-datatype-checkbox-10"]',
	posts: '[data-test-id="dyd-datatype-checkbox-2"]',
	profileAndSettings: '[data-test-id="dyd-datatype-checkbox-7"]',
	tiktokLive: '[data-test-id="dyd-datatype-checkbox-13"]',
	tiktokShop: '[data-test-id="dyd-datatype-checkbox-12"]',
	yourActivity: '[data-test-id="dyd-datatype-checkbox-4"]',
} as const;

/** Known data type name labels by test ID (as observed). */
export const dataTypeNameById = {
	comments: '[data-test-id="dyd-datatype-name-9"]',
	directMessages: '[data-test-id="dyd-datatype-name-5"]',
	incomeWallet: '[data-test-id="dyd-datatype-name-11"]',
	likesAndFavourites: '[data-test-id="dyd-datatype-name-8"]',
	locationReviews: '[data-test-id="dyd-datatype-name-10"]',
	posts: '[data-test-id="dyd-datatype-name-2"]',
	profileAndSettings: '[data-test-id="dyd-datatype-name-7"]',
	tiktokLive: '[data-test-id="dyd-datatype-name-13"]',
	tiktokShop: '[data-test-id="dyd-datatype-name-12"]',
	yourActivity: '[data-test-id="dyd-datatype-name-4"]',
} as const;

// ─── Request data button ────────────────────────────────────────────────────

export const requestDataButton: ElementSelector = {
	primary: '[data-test-id="dyd-request-button"]',
	fallbacks: [
		// Structural: full-width large primary TUXButton at the bottom
		".TUXButton--default.TUXButton--large.TUXButton--primary",
	],
	description:
		'The main "Request data" submit button at the bottom of the page',
};

// ─── Download tab: request cards ─────────────────────────────────────────────
//
// Both active and past requests use the same card structure (`dyd-card`).
// Active cards have a cancel button inside `dyd-button`; past/expired cards
// show a text status ("Expired") instead.

export const requestCard: ElementSelector = {
	primary: '[data-test-id="dyd-card"]',
	fallbacks: [],
	description:
		"A request card container — active or past (use querySelectorAll for multiple)",
};

export const requestDate: ElementSelector = {
	primary: '[data-test-id="dyd-user"]',
	fallbacks: [],
	description:
		'Shows request date text (e.g. "Requested on Feb 10, 2026"). ' +
		"Appears in both active and past request cards.",
};

export const requestStatusContainer: ElementSelector = {
	primary: '[data-test-id="dyd-button"]',
	fallbacks: [],
	description:
		"Status area of a request card. Contains a cancel button for active " +
		'requests, or status text ("Expired") for past requests.',
};

export const requestDescription: ElementSelector = {
	primary: '[data-test-id^="dyd-choice-"]',
	fallbacks: [],
	description:
		'Shows what was requested (e.g. "Custom data from TikTok"). ' +
		"Use querySelectorAll to match all cards; the suffix increments per card.",
};

/**
 * Cancel button inside an active request card.
 * Only active (non-expired) cards have a button inside `dyd-button`;
 * expired cards only contain status text.
 */
export const cancelRequestButton: ElementSelector = {
	primary: '[data-test-id="dyd-button"] button',
	fallbacks: [
		'[data-test-id="dyd-button"] .TUXButton',
	],
	description:
		"Cancel button for an active request (only present in non-expired cards)",
};
