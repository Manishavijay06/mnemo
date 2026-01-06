console.log("Content script loaded");

document.addEventListener("mouseup", () => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return;

  const text = selection.toString().trim();
  if (!text) return;

  const range=selection.getRangeAt(0);
  const highlighter=document.createElement("span");

  highlighter.className="green-highlighter";
  highlighter.style.backgroundColor="#f73e72";
  highlighter.style.borderRadius="10px";

  try{
    range.surroundContents(highlighter);
    selection.removeAllRanges();
  }
  catch(e){
    console.warn("Highlighter not working");
  }
  console.log("📝 Selected text (content script):", text);

  chrome.runtime.sendMessage({
    type: "TEXT_SELECTED",
    text,
    url: window.location.href,
    title: document.title
  });
});