console.log("Content script loaded");

let mnemoButton = null;
let storedRange = null;

document.addEventListener("mouseup", (e) => {
  // If clicking the Mnemo button itself, ignore
  if (mnemoButton && mnemoButton.contains(e.target)) return;

  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) {
    removeMnemoBtn();
    return;
  }

  const text = selection.toString().trim();
  if (!text) {
    removeMnemoBtn();
    return;
  }

  storedRange = selection.getRangeAt(0).cloneRange();
  const rect = storedRange.getBoundingClientRect();

  addMnemoBtn(rect);
});

function removeMnemoBtn() {
  if (mnemoButton) {
    mnemoButton.remove();
    mnemoButton = null;
  }
}

function addMnemoBtn(rect) {
  removeMnemoBtn();

  mnemoButton = document.createElement("button");

  const icon = document.createElement("img");
  icon.src = chrome.runtime.getURL("icons/icon16.png");
  icon.style.width = "16px";
  icon.style.height = "16px";
  icon.style.marginRight = "6px";

  mnemoButton.appendChild(icon);
  mnemoButton.appendChild(document.createTextNode("Save it to Mnemo"));

  mnemoButton.style.position = "absolute";
  mnemoButton.style.top = `${window.scrollY + rect.top - 40}px`;
  mnemoButton.style.left = `${window.scrollX + rect.left}px`;
  mnemoButton.style.padding = "6px 10px";
  mnemoButton.style.fontSize = "12px";
  mnemoButton.style.background = "#000";
  mnemoButton.style.color = "#fff";
  mnemoButton.style.border = "none";
  mnemoButton.style.borderRadius = "6px";
  mnemoButton.style.cursor = "pointer";
  mnemoButton.style.zIndex = 9999;
  mnemoButton.style.display = "flex";
  mnemoButton.style.alignItems = "center";

  mnemoButton.addEventListener("mousedown", (e) => {
    e.preventDefault();
    highlightText();
  });

  document.body.appendChild(mnemoButton);
}

function highlightText() {
  if (!storedRange) return;

  const selectionText = storedRange.toString().trim();
  if (!selectionText) return;

  const range = storedRange;
  const commonAncestor = range.commonAncestorContainer;

  const walker = document.createTreeWalker(
    commonAncestor,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;

        const nodeRange = document.createRange();
        nodeRange.selectNodeContents(node);

        if (
          range.compareBoundaryPoints(Range.END_TO_START, nodeRange) < 0 &&
          range.compareBoundaryPoints(Range.START_TO_END, nodeRange) > 0
        ) {
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_REJECT;
      }
    }
  );

  const textNodes = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  textNodes.forEach((textNode) => {
    const nodeRange = document.createRange();
    nodeRange.selectNodeContents(textNode);

    if (textNode === range.startContainer) {
      nodeRange.setStart(textNode, range.startOffset);
    }
    if (textNode === range.endContainer) {
      nodeRange.setEnd(textNode, range.endOffset);
    }

    const span = document.createElement("span");
    span.style.backgroundColor = "#D8BFD8 ";
    span.style.borderRadius = "3px";
    span.style.padding = "2px 4px";

    nodeRange.surroundContents(span);
  });

  window.getSelection().removeAllRanges();
  removeMnemoBtn();
  storedRange = null;

  chrome.runtime.sendMessage({
    type: "TEXT_SELECTED",
    text: selectionText,
    url: window.location.href,
    title: document.title
  });
}
