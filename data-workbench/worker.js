'use strict';
globalThis.__dataWorkbenchHandlers = globalThis.__dataWorkbenchHandlers || {};
importScripts('lib/csv-workbench.js','lib/regex-workbench.js');
const handlers = globalThis.__dataWorkbenchHandlers;
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'mcp_tool_call') return false;
  (async () => {
    const fn = handlers[message.tool];
    if (typeof fn !== 'function') throw new Error(`Unknown tool: ${message.tool}`);
    return await fn(message.args || {});
  })().then(sendResponse, error => sendResponse({isError:true, content:[{type:'text', text:error && error.message ? error.message : String(error)}]}));
  return true;
});
