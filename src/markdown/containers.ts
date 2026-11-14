import type MarkdownIt from 'markdown-it';

export function containersPlugin(md: MarkdownIt) {
  // Parser for :::tabs, :::tab, and :::steps
  md.block.ruler.before('fence', 'custom_containers', (state, startLine, endLine, silent) => {
    const start = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];
    const lineText = state.src.slice(start, max).trim();

    const match = lineText.match(/^:::\s*(tabs|tab|steps)(?:\s+(.*))?$/i);
    if (!match) return false;

    if (silent) return true;

    const kind = match[1].toLowerCase();
    const info = match[2]?.trim() || '';

    // Find closing :::
    let nextLine = startLine + 1;
    let nesting = 1;
    let foundClosing = false;

    while (nextLine < endLine) {
      const lineStart = state.bMarks[nextLine] + state.tShift[nextLine];
      const lineMax = state.eMarks[nextLine];
      const currentLineText = state.src.slice(lineStart, lineMax).trim();

      if (/^:::\s*(tabs|tab|steps)/i.test(currentLineText)) {
        nesting++;
      } else if (currentLineText === ':::') {
        nesting--;
        if (nesting === 0) {
          foundClosing = true;
          break;
        }
      }
      nextLine++;
    }

    const tokenOpen = state.push(`container_${kind}_open`, kind === 'steps' ? 'ol' : 'div', 1);
    tokenOpen.block = true;
    tokenOpen.info = info;
    tokenOpen.map = [startLine, nextLine];

    const oldParentType = state.parentType;
    state.parentType = 'root';
    state.md.block.tokenize(state, startLine + 1, nextLine);
    state.parentType = oldParentType;

    const tokenClose = state.push(`container_${kind}_close`, kind === 'steps' ? 'ol' : 'div', -1);
    tokenClose.block = true;

    state.line = foundClosing ? nextLine + 1 : nextLine;
    return true;
  });

  // Renderer rules
  md.renderer.rules.container_tabs_open = () => {
    return '<div class="tabs">\n';
  };

  md.renderer.rules.container_tabs_close = () => {
    return '</div>\n';
  };

  md.renderer.rules.container_tab_open = (tokens, idx) => {
    const title = tokens[idx].info || '';
    return `<div class="tab" data-title="${escapeHtml(title)}">\n`;
  };

  md.renderer.rules.container_tab_close = () => {
    return '</div>\n';
  };

  md.renderer.rules.container_steps_open = () => {
    return '<ol class="steps">\n';
  };

  md.renderer.rules.container_steps_close = () => {
    return '</ol>\n';
  };

  // Core rule to ensure that inside container_steps, lists unwrap so <li> are direct children of <ol class="steps">
  md.core.ruler.push('steps_unwrap_lists', (state) => {
    const tokens = state.tokens;
    let insideSteps = false;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      if (token.type === 'container_steps_open') {
        insideSteps = true;
        continue;
      }
      if (token.type === 'container_steps_close') {
        insideSteps = false;
        continue;
      }

      if (insideSteps) {
        // If an inner <ol> or <ul> was generated directly inside <ol class="steps">,
        // remove the inner list wrappers so that its <li> items are direct children of <ol class="steps">
        if (token.type === 'ordered_list_open' || token.type === 'bullet_list_open') {
          token.hidden = true;
        } else if (token.type === 'ordered_list_close' || token.type === 'bullet_list_close') {
          token.hidden = true;
        }
      }
    }
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
