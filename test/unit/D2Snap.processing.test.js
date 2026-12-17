import { JSDOM } from "jsdom";

import { preProcessDOM, postProcessDOM, postProcessHTML } from "../../dist.lib/processing.js";


const PRE_PROCESSING_HTML = `<body><main><p>Daily specials</p></main><div aria-disabled="" class="menu"><!-- order: --><img src="bun.png"><p>Our hotdogs</p></div></body>`;
const EMPTY_ELEMENTS_HTML = `<body><div><section><div></div></section><element-actionable></element-actionable><p> </p><span>Fries</span><br></div></body>`;
const FORMATTING_HTML = `<div><h1>Our Burgers</h1><p>Flame-grilled <strong>beef</strong></p><br></div>`;
const MINIFYING_HTML = `<body>
  <div>
    <p>
      Crispy   fries
      <strong>with</strong> mayo
    </p>
  </div>
</body>`;


await test("Pre-process DOM for snapshot (identity)", async () => {
    const dom = new JSDOM(PRE_PROCESSING_HTML).window;
    const domRoot = dom.document.body;

    // No-processing options (expect identity)
    // In-place (virtual DOM root is live DOM root)
    await preProcessDOM(domRoot, domRoot, dom.document, {
        shadowDOM: false,
        uniqueIDs: false
    });

    assertEqual(
        domRoot.outerHTML,
        new JSDOM(PRE_PROCESSING_HTML).window.document.body.outerHTML,
        "Invalid pre-processed DOM (identity)"
    );
});

await test("Post-process DOM for snapshot (filtering)", async () => {
    const dom = new JSDOM(EMPTY_ELEMENTS_HTML).window;
    const domRoot = dom.document.body;

    const isActionableElementFn = element => [ "ELEMENT-ACTIONABLE" ].includes(element.tagName.toUpperCase());

    // No-processing options (expect identity)
    // In-place
    await postProcessDOM(domRoot, {
        filterEmptyElements: false,
        minify: false
    }, isActionableElementFn);

    assertEqual(
        domRoot.outerHTML,
        new JSDOM(EMPTY_ELEMENTS_HTML).window.document.body.outerHTML,
        "Invalid post-processed DOM (identity)"
    );

    // Processing
    // In-place
    await postProcessDOM(domRoot, {
        filterEmptyElements: true,
        minify: false
    }, isActionableElementFn);

    const expected = `<div><element-actionable></element-actionable><span>Fries</span><br></div>`;

    assertEqual(
        domRoot.innerHTML,
        expected,
        "Invalid post-processed DOM"
    );

    // Same-processing options (expect idempotency)
    // In-place
    await postProcessDOM(domRoot, {
        filterEmptyElements: true,
        minify: false
    }, isActionableElementFn);

    assertEqual(
        domRoot.innerHTML,
        expected,
        "Invalid post-processed DOM (idempotency)"
    );
});

await test("Post-process HTML snapshot", async () => {
    // No-processing options (expect identity)
    const htmlIdentity = await postProcessHTML(FORMATTING_HTML, {
        debug: false
    });

    assertEqual(
        htmlIdentity,
        FORMATTING_HTML,
        "Invalid post-processed HTML (identity)"
    );

    // Processing
    const html = await postProcessHTML(FORMATTING_HTML, {
        debug: true
    });

    assertEqual(
        html,
        `
        <div>
          <h1>
            Our Burgers
          </h1>
          <p>
            Flame-grilled <strong>beef</strong>
          </p>
          <br>
        </div>
        `
            .replace(/\n {8}/g, "\n")
            .trim(),
        "Invalid post-processed HTML"
    );
});

await test("Pre-process DOM for snapshot (shadow DOM)", async () => {
    const liveDOM = new JSDOM(`<body><x-order><span slot="title">Your order</span><b>2 tacos</b></x-order></body>`).window;
    liveDOM.document.querySelector("x-order")
        .attachShadow({ mode: "open" })
        .innerHTML = `<h2><slot name="title">fallback</slot></h2><div><button>Checkout</button><slot></slot></div>`;

    for(const shadowDOM of [ true, false ]) {
        const virtualDocument = liveDOM.document.implementation.createHTMLDocument("");
        const virtualDomRoot = virtualDocument.importNode(liveDOM.document.body, true);

        virtualDocument.documentElement.replaceChild(virtualDomRoot, virtualDocument.body);

        await preProcessDOM(virtualDomRoot, liveDOM.document.body, virtualDocument, {
            shadowDOM,
            uniqueIDs: false
        });

        assertEqual(
            virtualDomRoot.innerHTML,
            shadowDOM
                ? `<x-order><h2><span slot="title">Your order</span></h2><div><button>Checkout</button><b>2 tacos</b></div></x-order>`
                : `<x-order><span slot="title">Your order</span><b>2 tacos</b></x-order>`,
            `Invalid composed DOM (shadowDOM: ${shadowDOM})`
        );
    }
});

await test("Post-process DOM for snapshot (minify)", async () => {
    const dom = new JSDOM(MINIFYING_HTML).window;
    const domRoot = dom.document.body;

    // In-place
    await postProcessDOM(domRoot, {
        filterEmptyElements: false,
        minify: true
    }, () => false);

    assertEqual(
        domRoot.innerHTML,
        `<div><p>Crispy fries <strong>with</strong> mayo</p></div>`,
        "Invalid post-processed DOM (minify)"
    );
});
