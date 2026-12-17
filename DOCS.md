# D2Snap API

`webfuse-com/d2snap` is a typed JavaScript library implementing the [D2Snap](https://arxiv.org/abs/2508.04412) algorithm.

## How It Works – In a Nutshell

D2Snap reduces an input DOM by "averaging" features that render in the UI. The reduction is controlled by a defined ratio (e.g., `0.5`):

- **Element** nodes are folded into each other. The DOM height is set to reduce by ratio (with `0.5`: half the original height).
- **Text** contents are truncated at the least relevant sentences; relevance is translated by _TextRank_ centrality. Each text is set to reduce by ratio at the sentence level (with `0.5`: half of the sentences); texts are text nodes or, with the `prose` option, the text of an element across its child elements
- **Attribute** removal is implied with bottom-up folds (assumption: attributes are reflexive or forward-transitive). Additionally, attributes are removed if they score below a ratio-equivalent threshold (with `0.5`: all attributes less relevant than `0.5`). Scoring is thereby an affordance-frequency mapping between attribute names and a value on the ratio scale. Note that this technique is idempotent.

## Installation

#### Module

``` console
npm install webfuse-com/D2Snap
```

> Install [jsdom](https://github.com/jsdom/jsdom) to use the library with Node.js:
> ``` console
> npm install jsdom
> ```
> D2Snap is tested with jsdom 30 (requires Node.js `^22.22.2`, `^24.15.0`, or `>=26`). Older jsdom versions work, but are considerably slower on large DOMs.

``` js
import * as D2Snap from "@webfuse-com/d2snap";
```

#### Browser

``` html
<script src="https://cdn.jsdelivr.net/gh/webfuse-com/D2Snap@main/dist.browser/D2Snap.js"></script>
```

> The browser bundle exposes the API via the global `window.D2Snap`.

## Downsampling Functions

### `d2Snap()`

Downsample a DOM – given a DOM and downsampling ratios: specific ratios, or a ratios object.

``` ts
function d2Snap(
  domOrHTML: Document | Element | string,
  rE: number, rA: number, rT: number,
  options?: D2SnapOptions
): Promise<D2SnapResult>

function d2Snap(
  domOrHTML: Document | Element | string,
  ratios: { r?: number; rE?: number; rA?: number; rT?: number; },
  options?: D2SnapOptions
): Promise<D2SnapResult>
```

> The DOM-parsed input is always wrapped by a `BODY` element to allow destructive filtering operations on the passed root node.

#### Parameters

| Parameter | Description | Range |
| :-| :- | :- |
| `domOrHTML` | Input DOM given as fully qualified document reference (tree), an element reference (subtree) or an equivalent HTML serialisation. | `Document`, `Element`, `string` |
| `rE` | Element downsampling ratio. Controls the preserved DOM height by ratio. | `[0, 1]` |
| `rA` | Attribute downsampling ratio (threshold). Controls which attributes are preserved by score threshold (latent ratio if scores are affordance-frequency balanced). Attribute scores are predefined based on empirical adjustment, but can be overridden via `options`. | `[0, 1]` |
| `rT` | Text downsampling ratio. Controls the preserved sentence-based text length per text node (per element text with the `prose` option). | `[0, 1]` |
| `ratios` | Downsampling ratios object. Specific ratios (`rE`, `rA`, `rT`) fall back to `r`, else to `0` (no reduction). | `D2SnapRatios` |
| `options` | Specific configuration options (see below). | `D2SnapOptions` |

> Ratios outside of `[0, 1]` (or not of type `number`) throw a `RangeError`.

``` ts
await d2Snap(html, 0.5, 0.5, 0.5);        // specific ratios
await d2Snap(html, { r: 0.5 });           // equivalent: ratios object
await d2Snap(html, { r: 0.5, rT: 0 });    // all at 0.5, except text (no reduction)
await d2Snap(html, { rE: 0.8 });          // only elements (rA = rT = 0)
```

> `r` applies one value to all three ratios, which differ in kind: a relative ratio for `rE` and `rT`, but an absolute score threshold for `rA`.

> With `rT = 0`, all sentences are kept, but text is still re-joined at the sentence level: whitespace and line breaks between sentences are normalised (also within `PRE` and `TEXTAREA` elements).

> With the `prose` option, text is downsampled per element: the direct text nodes of an element form one text, ranked across its child elements, so complete sentences are kept (at least one per element). Element boundaries are hard boundaries: text within a child element (e.g., a link, a heading) is a text of its own. Child elements belong to the sentence at their position and are removed with dropped sentences – except actionable elements, which always survive in place; sentences containing actionable elements are ranked separately and rank first, so actionables tend to keep their context. With `rT = 0`, text remains untouched.

#### Return Value

``` ts
type D2SnapResult = {
  dom: Element,
  innerHTML: string; html: string;
  outerHTML: string;
  meta: {
    tokenEstimate: number;
    originalSize: number;
    sizeRatio: number;
    snapshotSize: number;
    timings?: {
      [ step: string ]: number;
    };
  }
}
```

| Property | Description |
| :-| :- |
| `dom` | The downsampled DOM, cloned from the input DOM; hydrated from serialised input. |
| `innerHTML`, `html` | The serialised downsampled DOM, excluding the root element. |
| `outerHTML` | The serialised downsampled DOM, including the root element. |
| `meta` | Information about the downsampling results: `tokenEstimate` – estimated token count of the HTML-serialised output DOM (based on [https://platform.openai.com](https://platform.openai.com/tokenizer)), `originalSize` – byte size (UTF-8) of the HTML-serialised input DOM, `sizeRatio` – size ratio of the HTML-serialised output DOM compared to the input DOM (`1` for an empty input with an empty output), `snapshotSize` – byte size (UTF-8) of the HTML-serialised output DOM, `timings` (debug mode only) – durations of individual downsampling steps. |

> The HTML-serialised input DOM is always parsed into a fully qualified document. For string or `Document` inputs, the returned `dom` is the cloned `BODY`.

> Sizes compare the same root: the `BODY` contents for documents (`HEAD` is not part of snapshots), and the element itself for element inputs.

#### Examples

``` ts
await d2Snap(`
  <section class="container" tabindex="3" required="true" type="example">
    <div class="mx-auto" data-topic="products" required="false">
      <h1>Our Pizza</h1>
      <div>
        <div class="shadow-lg">
          <h2>Margherita</h2>
          <p>
          A simple classic: mozzarella, tomatoes and basil.
          An everyday choice!
          </p>
          <button type="button">Add</button>
        </div>
        <div class="shadow-lg">
          <h2>Capricciosa</h2>
          <p>
            A rich taste: mozzarella, ham, mushrooms, artichokes and olives.
            A true favourite!
          </p>
          <button type="button">Add</button>
        </div>
      </div>
    </div>
  </section>`,
  0.9, 0.4, 0.7,
  {
    debug: true
  }
);
```

``` html
<section class="container">
  # Our Pizza ## Margherita A simple classic: mozzarella, tomatoes and basil.
  <button>
    Add
  </button>
  ## Capricciosa A rich taste: mozzarella, ham, mushrooms, artichokes and olives.
  <button>
    Add
  </button>
</section>
```

### `adaptiveD2Snap()`

Adaptively downsample a DOM – given downsampling results constraints rather than specific ratios.

``` ts
function adaptiveD2Snap(
  domOrHTML: Document | Element | string,
  maxTokens: number = 2**15,  // 32768
  maxIterations: number = 5,
  options?: D2SnapOptions
): Promise<AdaptiveD2SnapResult>
```

#### Parameters

| Parameter | Description | Range |
| :-| :- | :- |
| `domOrHTML` | Input DOM given as fully qualified document reference (tree), an element reference (subtree) or an equivalent HTML serialisation. | `Document`, `Element`, `string` |
| `maxTokens` | Maximum estimated amount of tokens the HTML-serialised output DOM is allowed to have. The result aims for being close to the bound (within 5 % below it, as far as the snapshot steps allow). Throws a `RangeError` if the constraint cannot be satisfied (`error.meta.lastEstimate`: token estimate of the most reduced snapshot). | `[0, ∞)` |
| `maxIterations` | Maximum amount of snapshots after the first (unreduced) one to try satisfying and approaching the `maxTokens` constraint. | `[0, ∞)` |
| `options` | Specific configuration options (see below). | `D2SnapOptions` |

#### Return Value

``` ts
type AdaptiveD2SnapResult = D2SnapResult & {
  parameters: {
    rE: number; rA: number; rT: number;
  };
  adaptiveIterations: number;
}
```

| Property | Description |
| :-| :- |
| `parameters` | Applied D2Snap downsampling parameters to satisfy the constraints (`rE = rA = rT`). |
| `adaptiveIterations` | Amount of snapshots taken after the first (unreduced) one. |

The parameters are searched along a single ratio `r = rE = rA = rT`, as tokens fall (roughly linearly, in steps) with `r`:

1. `r = 0`: if the unreduced snapshot satisfies the constraint, it is the closest possible result.
2. `r = 1`: if the most reduced snapshot does not satisfy the constraint, no snapshot does (`RangeError`).
3. In between, the bracket is narrowed with the ITP method (interpolate, truncate, project; [Oliveira & Takahashi, 2020](https://doi.org/10.1145/3423597)): as fast as interpolation on regular token curves, and never slower than bisection in the worst case. The search ends once a snapshot lies within 5 % below the bound, a snapshot leaves the bracket unchanged (plateau) while the closest snapshot lies within 15 % below the bound, the ratio is resolved to `0.001`, or the iterations are exhausted.

The snapshot closest to the bound without exceeding it is returned. The DOM is pre-processed (shadow DOM composition, unique IDs) only once: all snapshots of the search start from the same pre-processed DOM, which yields the same snapshots as individual `d2Snap()` calls.

> The token estimate refers to the HTML serialisation, so formatting (`debug`) counts towards the bound.

### Options

``` ts
interface D2SnapOptions {
  debug?: boolean;
  minify?: boolean;
  filterEmptyElements?: boolean;
  shadowDOM?: boolean;
  uniqueIDs?: boolean;
  attributeScores?: {
    [ name: string ]: number;
  };
  classifiers?: {
    actionableElement?: ElementClassifierFn<Element>;
    textFormattingElement?: ElementClassifierFn<Element>;
  };
  markdown?: boolean;
  prose?: boolean;
  sentenceRanker?: SentenceRankerFn | null;
};
```

| Property | Description |
| :-| :- |
| `debug` | Toggle debug mode. Debug mode collects timings of individual downsampling steps, output HTML is formatted. |
| `minify` | Toggle minification of the output DOM. |
| `filterEmptyElements` | Toggle removal of elements with no contents from the output DOM (void and actionable elements are kept). |
| `shadowDOM` | Toggle whether to compose open shadow roots (incl. slotted content) into the snapshot. Closed shadow roots are inaccessible, so only their light content is kept. |
| `uniqueIDs` | Toggle whether to add unique IDs to the input and output DOM via `data-uid` attribute. If the input DOM is a live reference, elements from the downsampled DOM can be traced back to elements in the live DOM (e.g., for dispatching actions). IDs are stable across snapshots of the same document. |
| `attributeScores` | Attribute scores for threshold-based removal (see [constants.defaults.ts](./src/constants.defaults.ts)). |
| `classifiers` | HTML syntax-to-concept classification callbacks: `actionableElement` – whether an element is actionable, `textFormattingElement` – whether an element is a text formatting element (translated to Markdown) (see [Classifiers](#classifiers)). |
| `markdown` | Toggle translating text formatting elements (`classifiers.textFormattingElement`) to Markdown. |
| `prose` | Toggle per-element text downsampling: the direct text nodes of an element form one text, ranked across its child elements (see the note on text downsampling above). Off: per text node (as described in the paper). |
| `sentenceRanker` | Callback that ranks the sentences of a text by relevance, or `null` for no ranking (the leading sentences are kept; see [Sentence Rankers](#sentence-rankers)). |

> The attribute scores map supports wildcard suffixes for hyphenated attribute names (e.g., `aria-*` or `data-*`; the longest matching prefix wins), and a fallback score via `*`.

#### Defaults

``` ts
{
  debug: false,
  minify: true,
  filterEmptyElements: true,
  shadowDOM: false,
  uniqueIDs: false,
  attributeScores: defaults.ATTRIBUTE_SCORES,
  classifiers: defaults.CLASSIFIERS,
  markdown: true,
  prose: false,
  sentenceRanker: defaults.SENTENCE_RANKER
}
```

## Defaults

All defaults are provided via the `defaults` namespace – to reuse them, e.g., in custom subsets, supersets, or orders. All defaults are frozen.

> Callbacks (classifiers, sentence rankers) are called synchronously. Errors thrown by a callback are not caught: they reject the promise returned by `d2Snap()` or `adaptiveD2Snap()`.

``` ts
import { defaults } from "@webfuse-com/d2snap";
```

| Property | Description |
| :-| :- |
| `ATTRIBUTE_SCORES` | Default attribute scores (`attributeScores` option). |
| `CLASSIFIERS` | Default classifiers (`classifiers` option): `{ actionableElement: classifiers.isActionableElement, textFormattingElement: classifiers.isTextElement }`. |
| `CLASSIFIER_SETTINGS` | Default settings per classifier callback (by name). |
| `SENTENCE_RANKER` | Default sentence ranker (`sentenceRanker` option): `sentenceRankers.textRank`. |
| `SENTENCE_RANKER_SETTINGS` | Default settings per sentence ranker callback (by name). |
| `classifiers` | All classifier callbacks. |
| `sentenceRankers` | All sentence ranker callbacks. |

### Classifiers

``` ts
type ElementClassifierFn<T> = (element: T) => boolean;
```

Classifiers decide on element concepts. Each callback accepts its settings as optional second argument; wrap it to override the defaults (see [Overriding Callbacks](#overriding-callbacks)).

| Callback | Description | Settings (defaults) |
| :-| :- | :- |
| `isActionableElement` | Whether an element is actionable (kept as is, e.g., not translated to Markdown). | `tagNames` – actionable tag names (`A`, `BUTTON`, `DETAILS`, `FORM`, `INPUT`, `LABEL`, `SELECT`, `OPTION`, `SUMMARY`, `TEXTAREA`), `roleAttributeValues` – actionable `role` attribute values (`button`, `checkbox`, `link`, `menuitem`, `menuitemcheckbox`, `menuitemradio`, `option`, `radio`, `searchbox`, `slider`, `spinbutton`, `switch`, `textbox`, `combobox`, `listbox`) |
| `isTextElement` | Whether an element is a text formatting element (translated to Markdown). | `tagNames` – text formatting tag names (`ADDRESS`, `BLOCKQUOTE`, `B`, `CODE`, `EM`, `FIGURE`, `FIGCAPTION`, `H1`–`H6`, `HR`, `IMG`, `LI`, `OL`, `P`, `PRE`, `SMALL`, `SPAN`, `STRONG`, `SUB`, `SUP`, `TABLE`, `TBODY`, `TD`, `THEAD`, `TH`, `TR`, `UL`) |

### Sentence Rankers

``` ts
type SentenceRankerFn = (sentences: string[]) => string[];
```

Sentence rankers order the sentences of a text by relevance (most relevant first). Text downsampling keeps the most relevant sentences, in their original order. With the `prose` option, the ranker receives sentences as visible (incl. the text of child elements), and sentences containing actionable elements are ranked separately and rank first. Up to one sentence ranker applies (`sentenceRanker` option); with `null`, sentences are not ranked, so the leading sentences are kept. Each callback accepts its settings as optional second argument; wrap it to override the defaults:

``` ts
const sentenceRanker = sentences => defaults.sentenceRankers.textRank(sentences, {
  damping: 0.85
});
```

| Callback | Description | Settings (defaults) |
| :-| :- | :- |
| `textRank` | Rank sentences by TextRank centrality (default). | `damping` – damping factor of the centrality iteration (`0.75`), `maxIterations` – maximum amount of centrality iterations (`20`), `minSimilarity` – minimum sentence similarity to connect sentences (`0.1`), `tolerance` – convergence tolerance of the centrality iteration (`1e-4`) |

### Overriding Callbacks

Default callbacks can be reused with custom settings: wrap the callback, pass the settings to override, and reuse the default settings (`defaults.CLASSIFIER_SETTINGS`, `defaults.SENTENCE_RANKER_SETTINGS`) to derive them. Omitted settings keep their defaults. The defaults themselves remain untouched.

#### Classifier

Reuse `isActionableElement` exactly as is – but with an additional actionable tag name (`X-BUTTON`). Actionable `role` attribute values keep their defaults; the text elements classifier remains the default:

``` ts
const isActionableElement = element => {
  return defaults.classifiers.isActionableElement(element, {
    tagNames: [
      ...defaults.CLASSIFIER_SETTINGS.isActionableElement.tagNames,
      "X-BUTTON"
    ]
  });
};

await d2Snap(html, 0.5, 0.5, 0.5, {
  classifiers: {
    actionableElement: isActionableElement
  }
});
```

#### Examples

Classifier override:

``` ts
await d2Snap(`
  <nav>
    <button>Add fries</button>
    <x-button>Checkout</x-button>
    <h2>Sides</h2>
  </nav>`,
  0.5, 0.5, 0.5,
  {
    debug: true,
    classifiers: {
      actionableElement: isActionableElement
    }
  }
);
```

``` html
<nav>
  <button>
    Add fries
  </button>
  <x-button>
    Checkout
  </x-button>
  ## Sides
</nav>
```

> With the defaults, `X-BUTTON` is folded into text.

## Types

Types are provided for TypeScript usage:

``` ts
import type { D2SnapOptions, D2SnapResult } from "@webfuse-com/d2snap";
```

| Type | Description |
| :-| :- |
| `D2SnapOptions` | Options of `d2Snap()` and `adaptiveD2Snap()` (passed partially). |
| `D2SnapResult` | Result of `d2Snap()`. |
| `AdaptiveD2SnapResult` | Result of `adaptiveD2Snap()`. |
| `AdaptiveD2SnapError` | Error thrown by `adaptiveD2Snap()` for an unsatisfiable token limit (`meta.lastEstimate`). |
| `D2SnapRatios` | Downsampling ratios object of `d2Snap()`. |
| `D2SnapArgs` | Argument forms of `d2Snap()` following the DOM (e.g., to pass all forms through a wrapper). |
| `AttributeScoring` | Attribute scores (`attributeScores` option). |
| `ElementClassifierFn` | Classifier callback. |
| `SentenceRankerFn` | Sentence ranker callback. |

Settings types of the default callbacks are provided via the respective `defaults` namespaces, named after the callback (`<Callback>Settings`, e.g., `IsActionableElementSettings` for `isActionableElement`):

``` ts
import { defaults } from "@webfuse-com/d2snap";

const settings: Partial<defaults.classifiers.IsActionableElementSettings> = {
  tagNames: [ ...defaults.CLASSIFIER_SETTINGS.isActionableElement.tagNames, "X-BUTTON" ]
};
```

## Limitations

- **Long texts**: TextRank compares all sentence pairs of a text, so time and memory grow quadratically with the sentence count per text node (per element text with the `prose` option). A single text with tens of thousands of sentences can exhaust memory; use another sentence ranker, or `null`, for such input.
- **Wide text formatting elements**: Markdown translation converts each text formatting element as a whole. For a single element with thousands of children (e.g., a long list), the conversion time grows quadratically (avoid with `markdown: false`).
- **Deep nesting (Node.js)**: jsdom's HTML serializer exceeds the call stack at roughly 3,000 levels of nesting.
- **jsdom versions (Node.js)**: DOM operations of older jsdom versions grow superlinearly for wide or deep DOMs; use jsdom 30 or later.

## Using D2Snap-Downsampled DOM Snapshots with LLM-Based Web Agents

Calling D2Snap sits in the first step of the LLM-based agent loop: (1) taking a web page snapshot, (2) prompting the model with the snapshot and a directed task, (3) performing model-elicited actions in the live web page UI.

```
(1) snapshot ⟵ D2Snap()

(2) actions  ⟵ promptModel(snapshot)

(3) driveActions(actions)
```