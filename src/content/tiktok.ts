import { initPanel, type PanelControlGroup } from "./panel";
import * as sel from "../../platform/tiktok/selectors";

/**
 * Try to activate an element using multiple strategies.
 */
function simulateClick(el: Element, label: string): void {
	// Walk up to the nearest interactive element (button, input, [role="tab"])
	const interactive = el.closest("button, input, [role='tab']");
	const target = interactive ?? el;

	// For checkboxes/radios, use native .click() which toggles
	// the checked state and fires all the right events naturally.
	if (
		target instanceof HTMLInputElement &&
		(target.type === "checkbox" || target.type === "radio")
	) {
		target.click();
		return;
	}

	// For buttons and other elements, try multiple approaches
	if (target instanceof HTMLElement) {
		target.click();

		// Also dispatch a full MouseEvent in case .click() didn't work
		target.dispatchEvent(
			new MouseEvent("click", {
				bubbles: true,
				cancelable: true,
				view: window,
			}),
		);

		// For pointer-event based handlers (TikTok uses pointerdown/pointerup)
		target.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true }),
		);
		target.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
	}
}

function clickSelector(selector: sel.ElementSelector): void {
	let el = document.querySelector(selector.primary);
	if (el) {
		simulateClick(el, selector.description);
		return;
	}

	for (let i = 0; i < selector.fallbacks.length; i++) {
		el = document.querySelector(selector.fallbacks[i]);
		if (el) {
			simulateClick(el, selector.description);
			return;
		}
	}
}

function formatCamelCase(str: string): string {
	return str
		.replace(/([A-Z])/g, " $1")
		.replace(/^./, (s) => s.toUpperCase())
		.trim();
}

const controlGroups: PanelControlGroup[] = [
	{
		title: "Tabs",
		controls: [
			{
				label: "Request data",
				action: () => clickSelector(sel.requestDataTab),
			},
			{
				label: "Download data",
				action: () => clickSelector(sel.downloadDataTab),
			},
		],
	},
	{
		title: "Format",
		controls: [
			{ label: "JSON", action: () => clickSelector(sel.formatJsonRadio) },
			{ label: "TXT", action: () => clickSelector(sel.formatTxtRadio) },
		],
	},
	{
		title: "Data selection",
		controls: [
			{
				label: "Select/Deselect all",
				action: () => clickSelector(sel.selectAllClearButton),
			},
		],
	},
	{
		title: "Data types",
		controls: Object.entries(sel.dataTypeCheckboxById).map(
			([key, cssSelector]) => ({
				label: formatCamelCase(key),
				action: () => {
					const el =
						document.querySelector<HTMLElement>(cssSelector);
					if (el) {
						simulateClick(el, key);
					}
				},
			}),
		),
	},
	{
		title: "Submit",
		controls: [
			{
				label: "Request data",
				action: () => clickSelector(sel.requestDataButton),
			},
		],
	},
];

// CTA sequence: JSON format → Deselect all → Select Posts only
const ctaActions = [
	() => clickSelector(sel.formatJsonRadio),
	() => clickSelector(sel.selectAllClearButton),
	() => {
		const el = document.querySelector<HTMLElement>(
			sel.dataTypeCheckboxById.posts,
		);
		if (el) simulateClick(el, "posts");
	},
];

initPanel("tiktok", {
	controlGroups,
	probeSelectors: [sel.formatTxtRadio.primary, sel.formatJsonRadio.primary],
	platformName: "TikTok",
	ctaActions,
	stage1CtaLabel: "Next: request data",
	stage1CtaAction: () => clickSelector(sel.requestDataButton),
	successSelector: sel.cancelRequestButton.primary,
});
