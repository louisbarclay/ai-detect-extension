import { initPanel, type PanelControlGroup } from "./panel";
import * as sel from "../../platform/google-takeout/selectors";

function clickSelector(selector: sel.ElementSelector): void {
	const el = sel.querySelector(document, selector);
	if (el instanceof HTMLElement) el.click();
}

const controlGroups: PanelControlGroup[] = [
	{
		title: "Products",
		controls: [
			{
				label: "Select all",
				action: () => clickSelector(sel.selectAllButton),
			},
			{
				label: "Deselect all",
				action: () => clickSelector(sel.deselectAllButton),
			},
			{
				label: "YouTube checkbox",
				action: () => {
					const cb = sel.getProductCheckbox(document, "youtube");
					if (cb) cb.click();
				},
			},
		],
	},
	{
		title: "YouTube formats",
		controls: [
			{
				label: "Multiple formats",
				action: () =>
					clickSelector(sel.youtubeMultipleFormatsButton),
			},
			{
				label: "Content selection",
				action: () =>
					clickSelector(sel.youtubeContentSelectionButton),
			},
		],
	},
	{
		title: "Data selection modal",
		controls: [
			{
				label: "Videos checkbox",
				action: () => clickSelector(sel.youtubeVideosCheckbox),
			},
			{
				label: "OK",
				action: () =>
					clickSelector(sel.dataSelectionModalOkButton),
			},
		],
	},
	{
		title: "Format modal",
		controls: [
			{
				label: "Open dropdowns",
				action: () => {
					const dropdowns = sel.querySelectorAll(
						document,
						sel.allFormatDropdowns,
					);
					for (const d of dropdowns) {
						if (d instanceof HTMLElement) d.click();
					}
				},
			},
			{
				label: "Select JSON",
				action: () => clickSelector(sel.formatOptionJson),
			},
			{
				label: "Select HTML",
				action: () => clickSelector(sel.formatOptionHtml),
			},
			{
				label: "OK",
				action: () => clickSelector(sel.formatModalOkButton),
			},
		],
	},
	{
		title: "Navigation",
		controls: [
			{
				label: "Next step",
				action: () => clickSelector(sel.nextStepButton),
			},
			{
				label: "Create export",
				action: () => clickSelector(sel.createExportButton),
			},
			{
				label: "Manage exports",
				action: () => clickSelector(sel.manageExportsLink),
			},
		],
	},
];

// CTA sequence: Deselect all → YouTube → Multiple formats → JSON → OK →
// Content selection → Videos → OK → Next step
const ctaActions = [
	() => clickSelector(sel.deselectAllButton),
	() => {
		const cb = sel.getProductCheckbox(document, "youtube");
		if (cb) cb.click();
	},
	() => clickSelector(sel.youtubeMultipleFormatsButton),
	() => clickSelector(sel.formatOptionJson),
	() => clickSelector(sel.formatModalOkButton),
	() => clickSelector(sel.youtubeContentSelectionButton),
	() => clickSelector(sel.youtubeVideosCheckbox),
	() => clickSelector(sel.dataSelectionModalOkButton),
	() => clickSelector(sel.nextStepButton),
];

initPanel("youtube", {
	controlGroups,
	probeSelectors: [sel.step1Tab.primary, sel.allProductContainers.primary],
	platformName: "YouTube",
	ctaActions,
	stage1CtaLabel: "Next: create export",
	stage1CtaAction: () => clickSelector(sel.createExportButton),
	successSelector: sel.cancelExportButton.primary,
});
