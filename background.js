console.log("Background worker started");

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("📩 Message received in background");
  console.log("Message:", message);
  console.log("From tab:", sender?.tab?.id);
  console.log("From URL:", sender?.tab?.url);

  sendResponse({ status: "ok" });

  // REQUIRED in Manifest V3
  return true;
});
