'use strict';
// code-audit-toolkit: unified offline code/security audit toolkit for AntiGem.
// Merges secret-scanner, license-audit, code-review-offline, trace-translator.

globalThis.__codeAuditToolkitHandlers = globalThis.__codeAuditToolkitHandlers || {};

importScripts(
  'lib/secret-scanner.js',
  'lib/license-audit.js'
);

const handlers = globalThis.__codeAuditToolkitHandlers;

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
