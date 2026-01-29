console.log("Content script loaded");

let mnemoToolbar = null;
let storedRange = null;

const COLORS = {
  yellow: "#fff3a0",
  green: "#b7f7c1",
  blue: "#bcdcff",
  pink: "#ffc0da"
};

const handleSelection = (e) => {
  // Ignore right-clicks for toolbar trigger if it's a mouse event
  if (e && e.type === "mouseup" && e.button !== 0) return;

  // If clicking inside the toolbar, don't trigger selection logic
  if (e && e.target && mnemoToolbar && mnemoToolbar.contains(e.target)) {
    return;
  }

  // Small delay to ensure the selection is fully updated in the DOM
  setTimeout(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      // Don't remove immediately on mouseup if we might be clicking a button
      if (!e || (e.target && !e.target.closest(".mnemo-toolbar"))) {
        removeToolbar();
      }
      return;
    }

    const text = selection.toString().trim();
    if (!text) {
      removeToolbar();
      return;
    }

    try {
      storedRange = selection.getRangeAt(0).cloneRange();
      const rect = storedRange.getBoundingClientRect();

      // Don't show if the selection rect has no size (hidden text)
      if (rect.width === 0 || rect.height === 0) return;

      showToolbar(rect);
    } catch (err) {
      console.error("Mnemo selection error:", err);
    }
  }, 10);
};

document.addEventListener("mouseup", handleSelection);
document.addEventListener("keyup", handleSelection); // Handle keyboard selection

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" || (e.altKey && e.key.toLowerCase() === "m")) {
    removeToolbar();
  }
});

function removeToolbar() {
  if (mnemoToolbar) {
    mnemoToolbar.remove();
    mnemoToolbar = null;
  }
}

function showToolbar(rect) {
  removeToolbar();

  mnemoToolbar = document.createElement("div");
  mnemoToolbar.className = "mnemo-toolbar mnemo-ignore";

  Object.assign(mnemoToolbar.style, {
    position: "absolute",
    top: `${window.scrollY + rect.top - 54}px`,
    left: `${window.scrollX + rect.left + (rect.width / 2) - 100}px`,
    backgroundColor: "rgba(255, 255, 255, 0.82)",
    backdropFilter: "blur(16px)",
    webkitBackdropFilter: "blur(16px)",
    border: "1px solid rgba(255, 255, 255, 0.4)",
    borderRadius: "32px",
    padding: "6px 10px",
    display: "flex",
    alignItems: "center",
    gap: "4px",
    zIndex: "2147483647",
    boxShadow: "0 10px 40px rgba(0,0,0,0.1), 0 2px 8px rgba(0,0,0,0.05)",
    pointerEvents: "auto",
    animation: "mnemo-slide-up 0.25s cubic-bezier(0.18, 0.89, 0.32, 1.28)",
    transition: "all 0.2s ease"
  });

  if (!document.getElementById("mnemo-styles")) {
    const style = document.createElement("style");
    style.id = "mnemo-styles";
    style.textContent = `
      @keyframes mnemo-slide-up {
        from { opacity: 0; transform: translateY(12px) scale(0.9); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .mnemo-btn {
        border: none;
        background: transparent;
        cursor: pointer;
        padding: 6px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        color: #444;
      }
      .mnemo-btn:hover { 
        background-color: rgba(0, 0, 0, 0.06);
        transform: scale(1.15);
        color: #000;
      }
      .mnemo-btn:active {
        transform: scale(0.95);
      }
      .color-dot {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2px solid #fff;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      }
      .mnemo-separator {
        width: 1px;
        height: 20px;
        background: rgba(0,0,0,0.1);
        margin: 0 4px;
      }
    `;
    document.head.appendChild(style);
  }

  // Color Buttons
  Object.entries(COLORS).forEach(([name, hex]) => {
    const btn = document.createElement("button");
    btn.className = "mnemo-btn";
    btn.title = `Highlight ${name}`;

    const dot = document.createElement("div");
    dot.className = "color-dot";
    dot.style.backgroundColor = hex;

    btn.appendChild(dot);
    btn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      highlightText(hex);
    });
    mnemoToolbar.appendChild(btn);
  });

  const sep = document.createElement("div");
  sep.className = "mnemo-separator";
  mnemoToolbar.appendChild(sep);

  // Copy Button
  const copyBtn = document.createElement("button");
  copyBtn.className = "mnemo-btn";
  copyBtn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>
  `;
  copyBtn.title = "Copy Selection";
  copyBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const text = storedRange.toString().trim();
    navigator.clipboard.writeText(text).then(() => {
      removeToolbar();
    });
  });
  mnemoToolbar.appendChild(copyBtn);

  // Eraser Button
  const eraseBtn = document.createElement("button");
  eraseBtn.className = "mnemo-btn";
  eraseBtn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 20H7L3 16C2.5 15.5 2.5 14.5 3 14L13 4L21 12L16 17"></path>
      <path d="M11 15L16 10"></path>
    </svg>
  `;
  eraseBtn.title = "Clear Highlight";
  eraseBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    eraseHighlightedSelection();
  });
  mnemoToolbar.appendChild(eraseBtn);

  document.body.appendChild(mnemoToolbar);
}

function highlightText(color) {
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
      span.style.backgroundColor = color;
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
  removeToolbar();
  storedRange = null;

  // Safe message sending
  if (chrome.runtime && chrome.runtime.id) {
    chrome.runtime.sendMessage({
      type: "TEXT_SELECTED",
      text: selectionText,
      url: window.location.href,
      title: document.title
    }, () => {
      if (chrome.runtime.lastError) {
        // Extension context invalidated, ignore
      }
    });
  }
}

function eraseHighlightedSelection() {
  if (!storedRange) return;

  const highlights = document.querySelectorAll(".mnemo-highlight");
  const groupsToErase = new Set();

  highlights.forEach(span => {
    if (storedRange.intersectsNode(span)) {
      groupsToErase.add(span.dataset.mnemoGroup);
    }
  });

  groupsToErase.forEach(groupId => {
    const group = document.querySelectorAll(`.mnemo-highlight[data-mnemo-group="${groupId}"]`);
    group.forEach(s => unwrapSpan(s));
  });

  window.getSelection().removeAllRanges();
  removeToolbar();
  storedRange = null;
}

function unwrapSpan(span) {
  const parent = span.parentNode;
  if (!parent) return;

  const text = document.createTextNode(span.textContent);
  span.replaceWith(text);
  parent.normalize();
}

document.addEventListener("mousedown", (e) => {
  if (mnemoToolbar && !mnemoToolbar.contains(e.target)) {
    removeToolbar();
  }
});

