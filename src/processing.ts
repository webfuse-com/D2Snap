import { type D2SnapOptions } from "./types.js";
import { NodeFilter } from "./enums.js";
import { minifyDOM, resolveComposedChildNodes, traverseDom } from "./util.dom.js";
import { formatHTML, isVoidElement } from "./util.html.js";
import { assignUniqueID } from "./unique-ids.js";


type DOMPreProcessingOptions = Pick<D2SnapOptions, "shadowDOM" | "uniqueIDs">;

interface DOMPostProcessingOptions {
	filterEmptyElements: boolean;
	minify: boolean;
}

interface HTMLPostProcessingOptions {
	debug: boolean;
}


function hasSlotChildNode(virtualNode: Node): boolean {
	return !!(virtualNode as Element).querySelector?.(":scope > slot");
}

function composeAndMapChildNodes(
	virtualNode: Node,
	liveNode: Node,
	liveByVirtual: Map<Node, Node>,
	document: Document,
	shadowDOM: boolean
): void {
	// Shadow host or slot parent: replace with the composed (rendered) children.
	if(shadowDOM && ((liveNode as Element).shadowRoot || hasSlotChildNode(virtualNode))) {
		const liveChildNodes: Node[] = resolveComposedChildNodes(liveNode);
		const virtualChildNodes: Node[] = liveChildNodes
			.map((liveChildNode: Node) => document.importNode(liveChildNode, true));

		(virtualNode as Element).replaceChildren(...virtualChildNodes);

		for(let i = 0; i < virtualChildNodes.length; i++) {
			liveByVirtual.set(virtualChildNodes[i], liveChildNodes[i]);
		}

		return;
	}

	const virtualChildNodes: NodeListOf<ChildNode> = virtualNode.childNodes;
	const liveChildNodes: NodeListOf<ChildNode> = liveNode.childNodes;

	for(let i = 0; i < Math.min(virtualChildNodes.length, liveChildNodes.length); i++) {
		if(virtualChildNodes[i].nodeName !== liveChildNodes[i].nodeName) continue;

		liveByVirtual.set(virtualChildNodes[i], liveChildNodes[i]);
	}
}

export function preProcessDOM(
	virtualDomRoot: Element,
	liveDomRoot: Element,
	document: Document,
	options: DOMPreProcessingOptions
): void {
	if(!options.shadowDOM && !options.uniqueIDs) return;

	// Lazy pairing during the traversal: a node's children are paired (and composed,
	// in case of enabled shadow DOM) when the node is visited.
	const liveByVirtual: Map<Node, Node> = new Map<Node, Node>();

	// Non-full document input snippets are wrapped by BODY: pair the wrapped child.
	const virtualDomRootEquivalent: Element = (virtualDomRoot.tagName === liveDomRoot.tagName)
		? virtualDomRoot
		: (virtualDomRoot.firstElementChild ?? virtualDomRoot);

	liveByVirtual.set(virtualDomRootEquivalent, liveDomRoot);

	// Root node is not visited.
	(virtualDomRootEquivalent === virtualDomRoot)
		&& composeAndMapChildNodes(virtualDomRoot, liveDomRoot, liveByVirtual, document, options.shadowDOM);

	traverseDom<Element>(
		virtualDomRoot,
		NodeFilter.SHOW_ELEMENT,
		(element: Element) => {
			const pairedLiveElement: Element | undefined = liveByVirtual.get(element) as Element | undefined;

			if(!pairedLiveElement) return;

			// Compose
			composeAndMapChildNodes(element, pairedLiveElement, liveByVirtual, document, options.shadowDOM);

			// Unique IDs
			options.uniqueIDs
				&& assignUniqueID(element, pairedLiveElement, document);
		}
	);
}

export function postProcessDOM(
	domRoot: Element,
	options: DOMPostProcessingOptions,
	isActionableElement: (elementNode: Element) => boolean
): void {
	// Remove elements that became empty
	if (options.filterEmptyElements) {
		// Reverse tree order: descendants precede their ancestors, so a single pass also removes
		// elements that become empty upon removal of their descendants (subtree query: no
		// document access).
		const elementNodes: Element[] = [ ...domRoot.getElementsByTagName("*") ];

		for (let i = elementNodes.length - 1; i >= 0; i--) {
			const elementNode: Element = elementNodes[i];

			if (isActionableElement(elementNode)) continue;
			if (isVoidElement(elementNode.tagName)) continue;
			if (elementNode.children.length || (elementNode.textContent ?? "").trim().length) continue;

			elementNode.remove();
		}
	}

	// Minify
	if(options.minify) {
		minifyDOM(domRoot);
	}
}

export function postProcessHTML(html: string, options: Partial<HTMLPostProcessingOptions>): string {
	const optionsWithDefaults: HTMLPostProcessingOptions = {
		debug: false,

		...options
	};

	let processedHTML = html;

	// Format
	if (optionsWithDefaults.debug) {
		processedHTML = formatHTML(processedHTML);
	}

	return processedHTML;
}
