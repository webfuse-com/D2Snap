import { NodeFilter } from "./enums.js";
import { minifyDOM, resolveComposedChildNodes, traverseDom } from "./util.dom.js";
import { formatHTML, isVoidElement } from "./util.html.js";
import { assignUniqueID } from "./unique-ids.js";
function hasSlotChildNode(virtualNode) {
  return !!virtualNode.querySelector?.(":scope > slot");
}
function composeAndMapChildNodes(virtualNode, liveNode, liveByVirtual, document, shadowDOM) {
  if (shadowDOM && (liveNode.shadowRoot || hasSlotChildNode(virtualNode))) {
    const liveChildNodes2 = resolveComposedChildNodes(liveNode);
    const virtualChildNodes2 = liveChildNodes2.map((liveChildNode) => document.importNode(liveChildNode, true));
    virtualNode.replaceChildren(...virtualChildNodes2);
    for (let i = 0; i < virtualChildNodes2.length; i++) {
      liveByVirtual.set(virtualChildNodes2[i], liveChildNodes2[i]);
    }
    return;
  }
  const virtualChildNodes = virtualNode.childNodes;
  const liveChildNodes = liveNode.childNodes;
  for (let i = 0; i < Math.min(virtualChildNodes.length, liveChildNodes.length); i++) {
    if (virtualChildNodes[i].nodeName !== liveChildNodes[i].nodeName) continue;
    liveByVirtual.set(virtualChildNodes[i], liveChildNodes[i]);
  }
}
function preProcessDOM(virtualDomRoot, liveDomRoot, document, options) {
  if (!options.shadowDOM && !options.uniqueIDs) return;
  const liveByVirtual = /* @__PURE__ */ new Map();
  const virtualDomRootEquivalent = virtualDomRoot.tagName === liveDomRoot.tagName ? virtualDomRoot : virtualDomRoot.firstElementChild ?? virtualDomRoot;
  liveByVirtual.set(virtualDomRootEquivalent, liveDomRoot);
  virtualDomRootEquivalent === virtualDomRoot && composeAndMapChildNodes(virtualDomRoot, liveDomRoot, liveByVirtual, document, options.shadowDOM);
  traverseDom(
    virtualDomRoot,
    NodeFilter.SHOW_ELEMENT,
    (element) => {
      const pairedLiveElement = liveByVirtual.get(element);
      if (!pairedLiveElement) return;
      composeAndMapChildNodes(element, pairedLiveElement, liveByVirtual, document, options.shadowDOM);
      options.uniqueIDs && assignUniqueID(element, pairedLiveElement, document);
    }
  );
}
function postProcessDOM(domRoot, options, isActionableElement) {
  if (options.filterEmptyElements) {
    const elementNodes = [...domRoot.getElementsByTagName("*")];
    for (let i = elementNodes.length - 1; i >= 0; i--) {
      const elementNode = elementNodes[i];
      if (isActionableElement(elementNode)) continue;
      if (isVoidElement(elementNode.tagName)) continue;
      if (elementNode.children.length || (elementNode.textContent ?? "").trim().length) continue;
      elementNode.remove();
    }
  }
  if (options.minify) {
    minifyDOM(domRoot);
  }
}
function postProcessHTML(html, options) {
  const optionsWithDefaults = {
    debug: false,
    ...options
  };
  let processedHTML = html;
  if (optionsWithDefaults.debug) {
    processedHTML = formatHTML(processedHTML);
  }
  return processedHTML;
}
export {
  postProcessDOM,
  postProcessHTML,
  preProcessDOM
};
