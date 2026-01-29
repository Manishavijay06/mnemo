console.log("Content script loaded");

let mnemoButton = null;
let storedRange = null;
let mnemoTimeout = null;

document.addEventListener("mouseup", (e) => {
  if (mnemoButton && mnemoButton.contains(e.target)) {
    return;
  }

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
  if (mnemoTimeout) {
    clearTimeout(mnemoTimeout);
    mnemoTimeout = null;
  }
  if (mnemoButton) {
    mnemoButton.remove();
    mnemoButton = null;
  }
}

function addMnemoBtn(rect) {
  removeMnemoBtn();

  mnemoButton = document.createElement("button");
  mnemoButton.className = "mnemo-ignore";

  mnemoButton.style.position = "absolute";
  mnemoButton.style.top = `${window.scrollY + rect.top - 40}px`;
  mnemoButton.style.left = `${window.scrollX + rect.left}px`;
  mnemoButton.style.padding = "6px";
  mnemoButton.style.background = "#000";
  mnemoButton.style.border = "none";
  mnemoButton.style.borderRadius = "8px";
  mnemoButton.style.cursor = "pointer";
  mnemoButton.style.zIndex = "2147483647";
  mnemoButton.style.display = "flex";
  mnemoButton.style.alignItems = "center";
  mnemoButton.style.justifyContent = "center";
  mnemoButton.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
  mnemoButton.style.pointerEvents = "auto";

  const icon = document.createElement("img");
  icon.src = chrome.runtime.getURL("icons/mnemo48.png");
  icon.alt = "Mnemo";
  icon.style.width = "16px";
  icon.style.height = "16px";
  icon.style.display = "block";

  mnemoButton.appendChild(icon);

  mnemoButton.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    highlightText();
  });

  document.body.appendChild(mnemoButton);

  mnemoTimeout = setTimeout(() => {
    removeMnemoBtn();
  }, 10000);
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
    null,
    false
  );

  const textNodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const nodeRange = document.createRange();
    nodeRange.selectNodeContents(node);

    if (
      range.compareBoundaryPoints(Range.END_TO_START, nodeRange) < 0 &&
      range.compareBoundaryPoints(Range.START_TO_END, nodeRange) > 0
    ) {
      textNodes.push(node);
    }
  }

  const groupId = Date.now().toString();

  textNodes.forEach((textNode) => {
    try {
      const nodeRange = document.createRange();
      nodeRange.selectNodeContents(textNode);

      let start = 0;
      let end = textNode.nodeValue.length;

      if (textNode === range.startContainer) start = range.startOffset;
      if (textNode === range.endContainer) end = range.endOffset;

      if (start === end && textNode.nodeValue.substring(start, end).trim() === "") {
        return;
      }

      const highlightRange = document.createRange();
      highlightRange.setStart(textNode, start);
      highlightRange.setEnd(textNode, end);

      const span = document.createElement("span");
      span.className = "mnemo-highlight";
      span.dataset.mnemoGroup = groupId;
      span.style.backgroundColor = "#D8BFD8";
      span.style.padding = "2px 0";
      span.style.cursor = "pointer";

      if (textNode === range.startContainer) {
        span.style.borderTopLeftRadius = "4px";
        span.style.borderBottomLeftRadius = "4px";
      }
      if (textNode === range.endContainer) {
        span.style.borderTopRightRadius = "4px";
        span.style.borderBottomRightRadius = "4px";
      }

      highlightRange.surroundContents(span);
    } catch (err) {
      console.error("Mnemo wrap error:", err);
    }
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

/* ---------------- UNHIGHLIGHT ---------------- */

let unhighlightMenu = null;

document.addEventListener("click", (e) => {
  const highlight = e.target.closest(".mnemo-highlight");

  if (highlight) {
    showUnhighlightMenu(e, highlight);
  } else if (unhighlightMenu && !unhighlightMenu.contains(e.target)) {
    removeUnhighlightMenu();
  }
});

function showUnhighlightMenu(e, targetSpan) {
  removeUnhighlightMenu();

  unhighlightMenu = document.createElement("button");
  unhighlightMenu.innerText = "Remove Highlight";

  unhighlightMenu.style.position = "absolute";
  unhighlightMenu.style.top = `${window.scrollY + e.clientY - 40}px`;
  unhighlightMenu.style.left = `${window.scrollX + e.clientX}px`;
  unhighlightMenu.style.background = "#000";
  unhighlightMenu.style.color = "#fff";
  unhighlightMenu.style.border = "none";
  unhighlightMenu.style.padding = "6px 10px";
  unhighlightMenu.style.fontSize = "12px";
  unhighlightMenu.style.borderRadius = "6px";
  unhighlightMenu.style.cursor = "pointer";
  unhighlightMenu.style.zIndex = "2147483647";
  unhighlightMenu.style.boxShadow = "0 4px 12px rgba(0,0,0,0.2)";

  unhighlightMenu.addEventListener("click", (ev) => {
    ev.stopPropagation();
    unhighlight(targetSpan);
    removeUnhighlightMenu();
  });

  document.body.appendChild(unhighlightMenu);
}

function removeUnhighlightMenu() {
  if (unhighlightMenu) {
    unhighlightMenu.remove();
    unhighlightMenu = null;
  }
}

function unhighlight(span) {
  const groupId = span.dataset.mnemoGroup;
  const group = document.querySelectorAll(
    `.mnemo-highlight[data-mnemo-group="${groupId}"]`
  );
  group.forEach(s => unwrapSpan(s));
}

function unwrapSpan(span) {
  const parent = span.parentNode;
  if (!parent) return;

  const text = document.createTextNode(span.textContent);
  span.replaceWith(text);
  parent.normalize();
}
