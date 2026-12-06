'use strict';
// image-toolkit: unified offline image/SVG toolkit for AntiGem.
// Merges image-metadata-scrubber, color-palette-extractor, sprite-sheet-cutter,
// screenshot-annotator, chart-craft, local-assets-lab (and recipes skill from image-pipeline).
// Each module registers its handlers on globalThis.__imageToolkitHandlers.

globalThis.__imageToolkitHandlers = globalThis.__imageToolkitHandlers || {};

importScripts(
  'lib/image-meta.js',
  'lib/color-palette.js',
  'lib/sprite-sheet.js',
  'lib/screenshot-annotator.js',
  'lib/chart-craft.js',
  'lib/local-assets.js'
);

const handlers = globalThis.__imageToolkitHandlers;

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
