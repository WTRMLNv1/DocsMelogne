import type MarkdownIt from 'markdown-it';
import { renderFluentIcon } from '../icons.js';

export function calloutsPlugin(md: MarkdownIt) {
  // Custom block parser for :::note, :::warning, :::tip
  const calloutTypes = ['note', 'warning', 'tip'];

  md.block.ruler.before('fence', 'callouts', (state, startLine, endLine, silent) => {
    const start = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];
    const lineText = state.src.slice(start, max).trim();

    // Check if line starts with ::: followed by note, warning, or tip
    const match = lineText.match(/^:::\s*(note|warning|tip)(?:\s+(.*))?$/i);
    if (!match) return false;

    if (silent) return true;

    const calloutType = match[1].toLowerCase();
    const info = match[2]?.trim() || '';
    const iconName = info.match(/(?:^|\s)icon=["']?([A-Za-z][A-Za-z0-9]*)["']?/)?.[1];
    const title = info.replace(/(?:^|\s)icon=["']?[A-Za-z][A-Za-z0-9]*["']?/g, '').trim();

    // Find closing :::
    let nextLine = startLine + 1;
    let foundClosing = false;

    while (nextLine < endLine) {
      const lineStart = state.bMarks[nextLine] + state.tShift[nextLine];
      const lineMax = state.eMarks[nextLine];
      const currentLineText = state.src.slice(lineStart, lineMax).trim();

      if (currentLineText === ':::') {
        foundClosing = true;
        break;
      }
      nextLine++;
    }

    const tokenOpen = state.push('callout_open', 'div', 1);
    tokenOpen.block = true;
    tokenOpen.info = calloutType;
    tokenOpen.meta = { title, iconName };
    tokenOpen.map = [startLine, nextLine];

    // Parse nested content
    const oldParentType = state.parentType;
    state.parentType = 'root';
    state.md.block.tokenize(state, startLine + 1, nextLine);
    state.parentType = oldParentType;

    const tokenClose = state.push('callout_close', 'div', -1);
    tokenClose.block = true;

    state.line = foundClosing ? nextLine + 1 : nextLine;
    return true;
  });

  md.renderer.rules.callout_open = (tokens, idx) => {
    const token = tokens[idx];
    const calloutType = token.info;
    const title = token.meta?.title;

    const defaults: Record<string, string> = {
      tip: 'LightbulbRegular', note: 'InfoRegular', warning: 'WarningRegular'
    };
    const icon = renderFluentIcon(token.meta?.iconName || defaults[calloutType], 'callout-icon-svg');
    let out = `<aside class="callout ${calloutType}" role="note"><span class="callout-icon">${icon}</span><div class="callout-content">`;
    if (title) {
      out += `<p class="callout-title">${escapeHtml(title)}</p>`;
    }
    return out;
  };

  md.renderer.rules.callout_close = () => {
    return '</div></aside>\n';
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
