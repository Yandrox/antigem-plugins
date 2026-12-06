'use strict';
// ui-test-toolkit: unified offline UI/browser/miniapp testing toolkit for AntiGem.
// Merges browser-flow-recorder and miniapp-test-runner.

globalThis.__uiTestToolkitHandlers = globalThis.__uiTestToolkitHandlers || {};

importScripts(
  'lib/browser-flow-recorder.js',
  'lib/miniapp-test-runner.js'
);

const handlers = globalThis.__uiTestToolkitHandlers;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    const tool = message.tool;
    const fn = handlers[tool];
    if (typeof fn !== 'function') throw new Error(`Unknown tool: ${tool}`);
    return await fn(message.args || {});
  })().then(sendResponse, error => sendResponse({
    isError: true,
    content: [{type: 'text', text: error && error.message ? error.message : String(error)}]
  }));
  return true;
});
