'use strict';
// json-toolkit: unified offline JSON toolkit for AntiGem.
// Merges json-pointer-editor and json-schema-from-samples.

globalThis.__jsonToolkitHandlers = globalThis.__jsonToolkitHandlers || {};

importScripts(
  'lib/json-pointer-editor.js',
  'lib/json-schema-from-samples.js'
);

const handlers = globalThis.__jsonToolkitHandlers;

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
