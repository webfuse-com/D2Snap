import isActionableElement from "./options.classifiers/is-actionable-element.js";
import isTextElement from "./options.classifiers/is-text-element.js";
import textRank from "./options.sentenceRankers/text-rank.js";
import { DEFAULT_SETTINGS as IS_ACTIONABLE_ELEMENT_SETTINGS } from "./options.classifiers/is-actionable-element.js";
import { DEFAULT_SETTINGS as IS_TEXT_ELEMENT_SETTINGS } from "./options.classifiers/is-text-element.js";
import { DEFAULT_SETTINGS as TEXT_RANK_SETTINGS } from "./options.sentenceRankers/text-rank.js";
import * as classifiers from "./options.classifiers.js";
import * as sentenceRankers from "./options.sentenceRankers.js";
const ATTRIBUTE_SCORES = Object.freeze({
  // Maximum preservance:
  "data-uid": 1,
  "role": 1,
  "alt": 1,
  // Affordance-frequency balanced (to render rA a latent ratio, otherwise threshold)
  "href": 0.91,
  "src": 0.83,
  "class": 0.77,
  "id": 0.68,
  "value": 0.43,
  "name": 0.4,
  "type": 0.38,
  "checked": 0.36,
  "controls": 0.36,
  "selected": 0.35,
  "disabled": 0.34,
  "readonly": 0.33,
  "required": 0.33,
  "label": 0.31,
  "lang": 0.3,
  "for": 0.3,
  "title": 0.29,
  "hidden": 0.28,
  "action": 0.27,
  "method": 0.27,
  "form": 0.26,
  "multiple": 0.26,
  "placeholder": 0.25,
  "accept": 0.24,
  "min": 0.23,
  "max": 0.23,
  "pattern": 0.22,
  "step": 0.22,
  "maxlength": 0.21,
  "minlength": 0.21,
  "srcset": 0.2,
  "sizes": 0.19,
  "rel": 0.18,
  "enctype": 0.17,
  "target": 0.17,
  "autofocus": 0.16,
  "tabindex": 0.16,
  "autocomplete": 0.15,
  "contenteditable": 0.15,
  "datetime": 0.15,
  "style": 0.1,
  "content": 0.05,
  "loop": 0.04,
  "muted": 0.04,
  "size": 0.04,
  "media": 0.03,
  "autoplay": 0.03,
  "poster": 0.03,
  "preload": 0.02,
  "spellcheck": 0.02,
  "download": 0.02,
  "hreflang": 0.02,
  "novalidate": 0.02,
  "accept-charset": 0.01,
  "autocapitalize": 0.01,
  "draggable": 0.01,
  "cite": 0.01,
  "usemap": 0.01,
  "ismap": 0,
  "dropzone": 0,
  "accesskey": 0,
  "coords": 0,
  "shape": 0,
  "ping": 0,
  "wrap": 0.01,
  "http-equiv": 0.01,
  "aria-*": 0.62,
  // Fallback:
  "*": 0
});
const CLASSIFIERS = Object.freeze({
  actionableElement: isActionableElement,
  textFormattingElement: isTextElement
});
const SENTENCE_RANKER = textRank;
const CLASSIFIER_SETTINGS = Object.freeze({
  isActionableElement: IS_ACTIONABLE_ELEMENT_SETTINGS,
  isTextElement: IS_TEXT_ELEMENT_SETTINGS
});
const SENTENCE_RANKER_SETTINGS = Object.freeze({
  textRank: TEXT_RANK_SETTINGS
});
export {
  ATTRIBUTE_SCORES,
  CLASSIFIERS,
  CLASSIFIER_SETTINGS,
  SENTENCE_RANKER,
  SENTENCE_RANKER_SETTINGS,
  classifiers,
  sentenceRankers
};
