/**
 * Google Takeout page element selectors.
 * URL: https://takeout.google.com/
 *
 * Google Takeout uses obfuscated CSS classes that change on deploys, so we
 * avoid relying on them as primary selectors. Instead we use:
 *
 *   1. `data-id`, `data-value`, `data-source-type` — stable, language-independent
 *   2. `jsname` — Google Closure internal names, reasonably stable
 *   3. `role` + structural attributes — semantic, language-independent
 *   4. `aria-label` — stable structure but content is TRANSLATED per locale
 *      (only used as last-resort fallbacks)
 *
 * Where aria-label is used in fallbacks, it contains the English text.
 * For non-English locales, prefer the primary/earlier fallback selectors.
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

// ─── Navigation ─────────────────────────────────────────────────────────────

export const manageExportsLink: ElementSelector = {
  primary: 'a[href="manage"]',
  fallbacks: [
    // English-only: aria-label on the link
    'a[aria-label="Manage exports"]',
  ],
  description: 'Link to the "Manage exports" page',
};

// ─── Step 1: Select data to include ─────────────────────────────────────────

/**
 * The "Select all" button. Its parent container has `jsname="rEaUVc"` and
 * is hidden (display:none) when all products are already selected.
 */
export const selectAllButton: ElementSelector = {
  primary: '[jsname="rEaUVc"] button[jsname="Pr7Yme"]',
  fallbacks: [
    'button[aria-label="Select all"]',
  ],
  description:
    'Button to select all products. Hidden when all are already selected.',
};

/**
 * The "Deselect all" button. Its parent container has `jsname="UylMne"` and
 * is hidden when no products are selected.
 */
export const deselectAllButton: ElementSelector = {
  primary: '[jsname="UylMne"] button[jsname="Pr7Yme"]',
  fallbacks: [
    'button[aria-label="Deselect all"]',
  ],
  description:
    'Button to deselect all products. Hidden when none are selected.',
};

/** Counter showing "N of M selected" in the step 1 header. */
export const selectedCounter: ElementSelector = {
  primary: '[jsname="kTXXyf"]',
  fallbacks: ['.oazxcd'],
  description: 'Text showing "N of M selected" count',
};

// ─── Product checkboxes ─────────────────────────────────────────────────────
//
// Each Google product row is wrapped in a container with:
//   - `data-id="<product-slug>"` (e.g. "youtube", "drive", "mail")
//   - `data-enabled="true|false"`
//   - `data-is-visible="true|false"`
//   - `jsname="E6bu2c"`
//
// The `data-id` attribute is the single best selector — it's language-
// independent and uniquely identifies each product.

/** All product row containers */
export const allProductContainers: ElementSelector = {
  primary: '[jsname="E6bu2c"][data-id]',
  fallbacks: ['.gGfIad[data-id]'],
  description: 'All product row containers (use querySelectorAll)',
};

/** All product checkboxes */
export const allProductCheckboxes: ElementSelector = {
  primary: '[jsname="E6bu2c"] input[type="checkbox"][jsname="YPqjbf"]',
  fallbacks: ['.gGfIad input[type="checkbox"]'],
  description: 'All product checkboxes (use querySelectorAll)',
};

/**
 * Find a product's container by its data-id slug.
 * Known slugs include: "youtube", "drive", "mail", "calendar", etc.
 */
export function getProductContainer(
  root: Document | Element,
  productId: string,
): Element | null {
  return (
    root.querySelector(`[jsname="E6bu2c"][data-id="${productId}"]`) ??
    root.querySelector(`[data-id="${productId}"][data-enabled]`)
  );
}

/**
 * Find a product's checkbox by its data-id slug.
 * This is the most robust way to target a specific product.
 */
export function getProductCheckbox(
  root: Document | Element,
  productId: string,
): HTMLInputElement | null {
  const container = getProductContainer(root, productId);
  if (!container) return null;
  return (
    container.querySelector<HTMLInputElement>(
      'input[type="checkbox"][jsname="YPqjbf"]',
    ) ?? container.querySelector<HTMLInputElement>('input[type="checkbox"]')
  );
}

/**
 * Get all product entries with their IDs, checkboxes, and enabled state.
 */
export function getAllProductEntries(root: Document | Element): Array<{
  container: Element;
  checkbox: HTMLInputElement;
  productId: string;
  enabled: boolean;
  visible: boolean;
}> {
  const containers = querySelectorAll(root, allProductContainers);
  const entries: Array<{
    container: Element;
    checkbox: HTMLInputElement;
    productId: string;
    enabled: boolean;
    visible: boolean;
  }> = [];

  for (const container of containers) {
    const productId = container.getAttribute('data-id');
    if (!productId) continue;
    const checkbox =
      container.querySelector<HTMLInputElement>(
        'input[type="checkbox"][jsname="YPqjbf"]',
      ) ?? container.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (!checkbox) continue;
    entries.push({
      container,
      checkbox,
      productId,
      enabled: container.getAttribute('data-enabled') === 'true',
      visible: container.getAttribute('data-is-visible') === 'true',
    });
  }
  return entries;
}

// ─── Product-specific: YouTube ──────────────────────────────────────────────

export const youtubeContainer: ElementSelector = {
  primary: '[data-id="youtube"][data-enabled]',
  fallbacks: ['[jsname="E6bu2c"][data-id="youtube"]'],
  description: 'YouTube product row container',
};

export const youtubeCheckbox: ElementSelector = {
  primary: '[data-id="youtube"] input[type="checkbox"][jsname="YPqjbf"]',
  fallbacks: [
    '[data-id="youtube"] input[type="checkbox"]',
  ],
  description: 'YouTube product checkbox',
};

/**
 * "Multiple formats" button for a product. Found inside a container with
 * `data-service="<product-slug>"`. The button itself has `jsname="cyPlw"`.
 */
export function getMultipleFormatsButton(
  root: Document | Element,
  productId: string,
): Element | null {
  return (
    root.querySelector(
      `[data-service="${productId}"] button[jsname="cyPlw"]`,
    ) ??
    root.querySelector(
      `[data-service="${productId}"] [jsname="cyPlw"]`,
    )
  );
}

export const youtubeMultipleFormatsButton: ElementSelector = {
  primary: '[data-service="youtube"] button[jsname="cyPlw"]',
  fallbacks: [
    '[data-service="youtube"] [jsname="cyPlw"]',
  ],
  description:
    'Button to open the format selection modal for YouTube data',
};

/**
 * "All data included" / content selection button for a product.
 * Found inside a container with `data-service="<product-slug>"`,
 * button has `jsname="DNRMdf"`.
 */
export function getContentSelectionButton(
  root: Document | Element,
  productId: string,
): Element | null {
  return (
    root.querySelector(
      `[data-service="${productId}"] button[jsname="DNRMdf"]`,
    ) ??
    root.querySelector(
      `[data-service="${productId}"] [jsname="DNRMdf"]`,
    )
  );
}

export const youtubeContentSelectionButton: ElementSelector = {
  primary: '[data-service="youtube"] button[jsname="DNRMdf"]',
  fallbacks: [
    '[data-service="youtube"] [jsname="DNRMdf"]',
  ],
  description:
    'Button to open content selection (e.g. "All YouTube data included")',
};

// ─── Content selection modal (YouTube data types) ───────────────────────────
//
// When "All YouTube data included" is clicked, a modal shows checkboxes for
// specific data types (videos, subscriptions, etc.). Each checkbox wrapper
// has a `data-value` attribute identifying the data type.

/** Videos checkbox in the YouTube content selection modal */
export const youtubeVideosCheckbox: ElementSelector = {
  primary: '[data-value="VIDEOS"] input[type="checkbox"][jsname="YPqjbf"]',
  fallbacks: [
    'input[type="checkbox"][name="videos"][value="VIDEOS"]',
  ],
  description: 'Videos checkbox in the YouTube data selection modal',
};

/**
 * OK button to close the content/data selection modal.
 * Same component pattern as the format modal OK button — both use
 * `data-id="EBS5u"` and `jsname="LgbsSe"`, but only one modal is open at a time.
 */
export const dataSelectionModalOkButton: ElementSelector = {
  primary: '[data-id="EBS5u"]',
  fallbacks: [
    '[role="button"][autofocus][jsname="LgbsSe"]',
  ],
  description: 'OK button in the data/content selection modal',
};

// ─── Format selection modal ─────────────────────────────────────────────────
//
// When "Multiple formats" is clicked, a modal/inline panel shows per-source
// format dropdowns. Each dropdown is a combobox with a listbox of options.
//
// Key attributes:
//   - Dropdown container: `data-source-type` identifies the data source
//   - Combobox trigger: `role="combobox"`
//   - Listbox: `role="listbox"` inside the dropdown
//   - Options: `role="option"` with `data-value` for the MIME type
//
// Known data-value values:
//   "text/html"        → HTML format
//   "application/json" → JSON format

/** All format dropdown combobox triggers in the modal */
export const allFormatDropdowns: ElementSelector = {
  primary: '[role="combobox"][jsname="oYxtQd"]',
  fallbacks: ['.rHGeGc-TkwUic[role="combobox"]'],
  description:
    'All format dropdown triggers in the format selection modal (use querySelectorAll)',
};

/**
 * Find a format dropdown by its data source type.
 * The `data-source-type` is on an ancestor container of the combobox.
 *
 * Known source types:
 *   "application/x-vnd.google-my-activity" — watch/search history
 */
export function getFormatDropdownBySourceType(
  root: Document | Element,
  sourceType: string,
): Element | null {
  // The data-source-type is on a container wrapping the combobox
  const container = root.querySelector(`[data-source-type="${sourceType}"]`);
  if (!container) return null;
  return (
    container.querySelector('[role="combobox"][jsname="oYxtQd"]') ??
    container.querySelector('[role="combobox"]')
  );
}

/**
 * Format option selectors within a dropdown listbox.
 * The `data-value` attribute holds the MIME type — completely language-independent.
 */
export const formatOptionJson: ElementSelector = {
  primary: '[role="option"][data-value="application/json"]',
  fallbacks: [],
  description: 'JSON format option in a format dropdown listbox',
};

export const formatOptionHtml: ElementSelector = {
  primary: '[role="option"][data-value="text/html"]',
  fallbacks: [],
  description: 'HTML format option in a format dropdown listbox',
};

/** The listbox containing format options (inside the dropdown popup) */
export const formatListbox: ElementSelector = {
  primary: '[role="listbox"][data-is-select-menu="true"]',
  fallbacks: ['[role="listbox"][jsname="rymPhb"]'],
  description: 'The listbox popup containing format options',
};

/**
 * OK button to close the format selection modal.
 * `data-id="EBS5u"` is observed but may not be stable across deploys.
 * The button uses `role="button"` with `jsname="LgbsSe"` and has `autofocus`.
 */
export const formatModalOkButton: ElementSelector = {
  primary: '[data-id="EBS5u"]',
  fallbacks: [
    // Autofocused role="button" in dialog context
    '[role="button"][autofocus][jsname="LgbsSe"]',
    // Class-based (less stable but structurally specific)
    '.uArJ5e.UQuaGc[role="button"]',
  ],
  description: 'OK button to confirm and close the format selection modal',
};

// ─── Step navigation ────────────────────────────────────────────────────────

/**
 * "Next step" button. Found within a container with `jsname="OCpkoe"`.
 * The button itself has `jsname="Pr7Yme"` (shared with other buttons,
 * so the parent jsname is essential for disambiguation).
 */
export const nextStepButton: ElementSelector = {
  primary: '[jsname="OCpkoe"] button[jsname="Pr7Yme"]',
  fallbacks: [
    'button[aria-label="Next step"]',
    // Class-based: UywwFc prefix classes are specific to step navigation
    'button.UywwFc-LgbsSe[jsname="Pr7Yme"]',
  ],
  description: 'Button to proceed to the next step',
};

/**
 * "Create export" button. Found within a container with `jsname="mtisEf"`.
 * Same button class/jsname pattern as "Next step" — parent jsname disambiguates.
 */
export const createExportButton: ElementSelector = {
  primary: '[jsname="mtisEf"] button[jsname="Pr7Yme"]',
  fallbacks: [
    'button[aria-label="Create export"]',
  ],
  description: 'Button to create/submit the export',
};

/**
 * Step 1 tab/header ("Select data to include").
 * Identifiable by `jsname="tJHJj"` and `role="tab"`.
 *
 * Note: After an export is created, the same element shows "Export progress"
 * instead. Use `exportProgressHeader` for that context, though both resolve
 * to the same DOM element.
 */
export const step1Tab: ElementSelector = {
  primary: '[jsname="tJHJj"][role="tab"]',
  fallbacks: [
    // The tab contains a step number and the section title
    '.HLEawd[role="tab"]',
  ],
  description: 'Step 1 tab header ("Select data to include")',
};

// ─── Export progress (after requesting) ──────────────────────────────────────

/**
 * "Export progress" tab header. Shown after an export has been created,
 * replacing the step 1 header. Same DOM element as `step1Tab` but in
 * the post-export context, its text reads "Export progress".
 */
export const exportProgressHeader: ElementSelector = {
  primary: '[jsname="tJHJj"][role="tab"]',
  fallbacks: [
    '.HLEawd[role="tab"]',
  ],
  description: 'Export progress tab header (shown after export is created)',
};

/**
 * "Cancel export" button. Appears in the export progress view for each
 * active export. The button has `jsname="gQ2Xie"` and an aria-label
 * starting with "Cancel export".
 */
export const cancelExportButton: ElementSelector = {
  primary: 'button[jsname="gQ2Xie"]',
  fallbacks: [
    'button[aria-label^="Cancel export"]',
  ],
  description: 'Cancel button for an active export in the export progress view',
};
