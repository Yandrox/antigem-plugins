'use strict';
// storage-toolkit: unified offline storage/config toolkit for AntiGem.
// Merges storage-cleaner and config-backup-diff. No destructive actions by default.

globalThis.__storageToolkitHandlers = globalThis.__storageToolkitHandlers || {};

importScripts(
  'lib/storage-cleaner.js',
  'lib/config-backup-diff.js'
);

const handlers = globalThis.__storageToolkitHandlers;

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
