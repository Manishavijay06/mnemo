console.log("Content script loaded");

let mnemoToolbar = null;
let storedRange = null;

const COLORS = {
  yellow: "#FFEB99",
  green: "#C9D9A7",
  blue: "#A0E7E5",
  pink: "#E6CFE6"
};

const handleSelection = (e) => {
  if (e && e.type === "mouseup" && e.button !== 0) return;

  if (e && e.target && mnemoToolbar && mnemoToolbar.contains(e.target)) {
    return;
  }

  setTimeout(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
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

      if (rect.width === 0 || rect.height === 0) return;

      showToolbar(rect);
    } catch (err) {
      console.error("Mnemo selection error:", err);
    }
  }, 10);
};

document.addEventListener("mouseup", handleSelection);
document.addEventListener("keyup", handleSelection);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" || (e.altKey && e.key.toLowerCase() === "m") || e.key === "Alt") {
    removeToolbar();
  }
});

function removeToolbar() {
  if (mnemoToolbar) {
    mnemoToolbar.remove();
    mnemoToolbar = null;
    clearSelection();
  }
}

function clearSelection() {
  try {
    window.getSelection().removeAllRanges();
  } catch (err) { }
}

function showToolbar(rect) {
  removeToolbar();

  mnemoToolbar = document.createElement("div");
  mnemoToolbar.className = "mnemo-toolbar mnemo-ignore";

  Object.assign(mnemoToolbar.style, {
    position: "absolute",
    top: `${window.scrollY + rect.top - 60}px`,
    left: `${window.scrollX + rect.left + (rect.width / 2)}px`,
    transform: "translateX(-50%)",
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    backdropFilter: "blur(20px)",
    webkitBackdropFilter: "blur(20px)",
    border: "1px solid rgba(0, 0, 0, 0.08)",
    borderRadius: "16px",
    padding: "0",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: "0",
    zIndex: "2147483647",
    boxShadow: "0 12px 32px rgba(0,0,0,0.12), 0 4px 12px rgba(0,0,0,0.08)",
    pointerEvents: "auto",
    animation: "mnemo-slide-up 0.2s ease-out",
    transition: "opacity 0.2s ease, transform 0.2s ease",
    minWidth: "200px",
    overflow: "hidden"
  });

  if (!document.getElementById("mnemo-styles")) {
    const style = document.createElement("style");
    style.id = "mnemo-styles";
    style.textContent = `
      @keyframes mnemo-slide-up {
        from { opacity: 0; transform: translate(-50%, 10px); }
        to { opacity: 1; transform: translate(-50%, 0); }
      }
      .mnemo-btn {
        border: none;
        background: transparent;
        cursor: pointer;
        padding: 8px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s ease;
        color: #555;
      }
      .mnemo-btn:hover { 
        background-color: rgba(0, 0, 0, 0.05);
        color: #000;
      }
      .mnemo-btn:active {
        transform: scale(0.92);
      }
      .mnemo-close-btn {
        margin-left: 2px;
        color: #999;
      }
      .mnemo-close-btn:hover {
        background-color: rgba(255, 59, 48, 0.1);
        color: #ff3b30;
      }
      .color-dot {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        border: 1.5px solid #fff;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
      }
      .mnemo-separator {
        width: 1px;
        height: 20px;
        background: rgba(0,0,0,0.08);
        margin: 0 6px;
      }
      .mnemo-meaning-container {
        padding: 10px 14px 12px 14px;
        border-top: 1px solid rgba(0,0,0,0.06);
        max-width: 300px;
        font-family: -apple-system, system-ui, sans-serif;
        background: white;
      }
      .mnemo-word {
        font-weight: 700;
        font-size: 16px;
        color: #111;
        display: flex;
        align-items: baseline;
        margin-bottom: 2px;
      }
      .mnemo-phonetic {
        color: #888;
        font-size: 13px;
        font-weight: 400;
        margin-left: 8px;
      }
      .mnemo-pos {
        font-style: italic;
        color: #007aff;
        font-size: 12px;
        margin-bottom: 4px;
        display: block;
      }
      .mnemo-definition {
        font-size: 13.5px;
        color: #444;
        line-height: 1.5;
      }
      .mnemo-loading {
        font-size: 12px;
        color: #888;
        font-style: italic;
        padding: 10px 14px;
        background: white;
        border-top: 1px solid rgba(0,0,0,0.06);
      }
    `;
    document.head.appendChild(style);
  }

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
    navigator.clipboard.writeText(text);
    removeToolbar();
  });
  mnemoToolbar.appendChild(copyBtn);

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

  const sep2 = document.createElement("div");
  sep2.className = "mnemo-separator";
  mnemoToolbar.appendChild(sep2);

  const closeBtn = document.createElement("button");
  closeBtn.className = "mnemo-btn mnemo-close-btn";
  closeBtn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  `;
  closeBtn.title = "Close Toolbar";
  closeBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    removeToolbar();
  });
  mnemoToolbar.appendChild(closeBtn);

  // Wrap buttons in a container for horizontal layout
  const btnContainer = document.createElement("div");
  Object.assign(btnContainer.style, {
    display: "flex",
    alignItems: "center",
    padding: "6px 10px"
  });

  // Move all current children to the container
  while (mnemoToolbar.firstChild) {
    btnContainer.appendChild(mnemoToolbar.firstChild);
  }
  mnemoToolbar.appendChild(btnContainer);
  mnemoToolbar.style.flexDirection = "column";
  mnemoToolbar.style.padding = "0";

  // Check for word meaning
  const selection = window.getSelection().toString().trim();
  if (selection && selection.split(/\s+/).length === 1 && /^[a-zA-Z]+$/.test(selection)) {
    const meaningDiv = document.createElement("div");
    meaningDiv.className = "mnemo-loading";
    meaningDiv.textContent = "Fetching meaning...";
    mnemoToolbar.appendChild(meaningDiv);
    fetchMeaning(selection, meaningDiv);
  }

  document.body.appendChild(mnemoToolbar);
}

async function fetchMeaning(word, container) {
  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`);
    if (!response.ok) throw new Error("Not found");
    const data = await response.json();

    if (data && data[0]) {
      const entry = data[0];
      const meaning = entry.meanings[0];
      const definition = meaning.definitions[0].definition;

      container.className = "mnemo-meaning-container";
      container.innerHTML = `
        <span class="mnemo-word">${entry.word}<span class="mnemo-phonetic">${entry.phonetic || ""}</span></span>
        <span class="mnemo-pos">${meaning.partOfSpeech}</span>
        <div class="mnemo-definition">${definition}</div>
      `;
    } else {
      container.remove();
    }
  } catch (err) {
    console.warn("Mnemo meaning error:", err);
    container.remove();
  }
}

const getPathToNode = (node) => {
  const path = [];
  while (node && node !== document.body) {
    let index = 0;
    let sibling = node.previousSibling;
    while (sibling) {
      if (sibling.nodeType === node.nodeType && sibling.nodeName === node.nodeName) {
        index++;
      }
      sibling = sibling.previousSibling;
    }
    path.unshift(`${node.nodeName.toLowerCase()}[${index}]`);
    node = node.parentNode;
  }
  return path.join(" > ");
};

const getNodeByPath = (path) => {
  if (!path) return null;
  const segments = path.split(" > ");
  let currentNode = document.body;

  for (const segment of segments) {
    const match = segment.match(/^(.*)\[(\d+)\]$/);
    if (!match) return null;
    const [_, name, index] = match;
    const sameTypeSiblings = Array.from(currentNode.childNodes).filter(
      (child) => child.nodeName.toLowerCase() === name
    );
    currentNode = sameTypeSiblings[parseInt(index, 10)];
    if (!currentNode) return null;
  }
  return currentNode;
};

const saveHighlightToStorage = async (highlightData) => {
  const url = window.location.href;
  try {
    const result = await chrome.storage.sync.get(url);
    const highlights = result[url] || [];
    highlights.push(highlightData);
    await chrome.storage.sync.set({ [url]: highlights });
  } catch (err) {
    console.error("Mnemo save error:", err);
  }
};

const removeHighlightFromStorage = async (groupId) => {
  const url = window.location.href;
  try {
    const result = await chrome.storage.sync.get(url);
    const highlights = result[url] || [];
    const filtered = highlights.filter((h) => h.groupId !== groupId);
    await chrome.storage.sync.set({ [url]: filtered });
  } catch (err) {
    console.error("Mnemo remove error:", err);
  }
};

const applyStoredHighlights = async () => {
  const url = window.location.href;
  try {
    const result = await chrome.storage.sync.get(url);
    const highlights = result[url] || [];
    for (const h of highlights) {
      const startNode = getNodeByPath(h.startContainerPath);
      const endNode = getNodeByPath(h.endContainerPath);
      if (startNode && endNode) {
        const range = document.createRange();
        try {
          range.setStart(startNode, h.startOffset);
          range.setEnd(endNode, h.endOffset);
          highlightText(h.color, range, h.groupId, false);
        } catch (e) {
          console.warn("Could not restore highlight:", h.text, e);
        }
      }
    }
  } catch (err) {
    console.error("Mnemo restore error:", err);
  }
};

function highlightText(color, rangeToUse = null, existingGroupId = null, shouldSave = true) {
  const range = rangeToUse || storedRange;
  if (!range) return;

  const selectionText = range.toString().trim();
  if (!selectionText) return;

  const commonAncestor = range.commonAncestorContainer;

  const walker = document.createTreeWalker(
    commonAncestor,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );

  const textNodes = [];
  if (commonAncestor.nodeType === Node.TEXT_NODE) {
    textNodes.push(commonAncestor);
  } else {
    const walker = document.createTreeWalker(
      commonAncestor,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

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
  }

  const groupId = existingGroupId || Date.now().toString();

  // Save BEFORE wrapping to keep DOM indices clean if possible, 
  // or use the original storedRange which is better.
  if (shouldSave) {
    const highlightData = {
      groupId,
      text: selectionText,
      color,
      startContainerPath: getPathToNode(range.startContainer),
      startOffset: range.startOffset,
      endContainerPath: getPathToNode(range.endContainer),
      endOffset: range.endOffset,
      timestamp: Date.now()
    };
    saveHighlightToStorage(highlightData);
  }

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

  if (chrome.runtime && chrome.runtime.id) {
    chrome.runtime.sendMessage({
      type: "TEXT_SELECTED",
      text: selectionText,
      url: window.location.href,
      title: document.title
    }, () => {
      if (chrome.runtime.lastError) {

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
    removeHighlightFromStorage(groupId);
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

// Restore highlights on load
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", applyStoredHighlights);
} else {
  applyStoredHighlights();
}
