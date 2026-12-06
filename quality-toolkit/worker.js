'use strict';
// quality-toolkit: unified offline plugin/MCP quality toolkit for AntiGem.
// Merges plugin-doctor, mcp-health-check, skill-linter (tools) and keeps
// plugin-upgrade-advisor + mcp-schema-designer as skills-only guidance.
// Non-destructive: reports/fixes are explicit; no merge/delete actions.

globalThis.__qualityToolkitHandlers = globalThis.__qualityToolkitHandlers || {};

importScripts(
  'lib/plugin-doctor.js',
  'lib/mcp-health-check.js',
  'lib/skill-linter.js'
);

const handlers = globalThis.__qualityToolkitHandlers;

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
