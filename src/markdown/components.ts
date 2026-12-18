import type MarkdownIt from 'markdown-it';
import { iconFromInfo, renderFluentIcon } from '../icons.js';

const COMPONENTS = new Set([
  'cards', 'card', 'accordion', 'item', 'expandable', 'columns', 'column',
  'fields', 'field', 'frame', 'tree', 'codegroup', 'code'
]);

export function componentsPlugin(md: MarkdownIt) {
  md.block.ruler.before('fence', 'dm_components', (state, startLine, endLine, silent) => {
    const start = state.bMarks[startLine] + state.tShift[startLine];
    const line = state.src.slice(start, state.eMarks[startLine]).trim();
    const opening = line.match(/^:::\s*([a-z][\w-]*)(?:\s+(.*))?$/i);
    if (!opening || !COMPONENTS.has(opening[1].toLowerCase())) return false;
    if (silent) return true;

    const name = opening[1].toLowerCase();
    const info = opening[2]?.trim() || '';
    let nextLine = startLine + 1;
    let depth = 1;
    let codeFence = '';
    let foundClose = false;

    for (; nextLine < endLine; nextLine++) {
      const offset = state.bMarks[nextLine] + state.tShift[nextLine];
      const current = state.src.slice(offset, state.eMarks[nextLine]).trim();
      const fence = current.match(/^(`{3,}|~{3,})/);
      if (fence) {
        if (!codeFence) codeFence = fence[1][0];
        else if (fence[1][0] === codeFence) codeFence = '';
        continue;
      }
      if (codeFence) continue;
      if (/^:::\s*$/.test(current)) {
        depth--;
        if (depth === 0) {
          foundClose = true;
          break;
        }
      } else if (/^:::\s*[a-z][\w-]*(?:\s+.*)?$/i.test(current)) {
        depth++;
      }
    }

    const token = state.push(`dm_${name}_open`, 'div', 1);
    token.block = true;
    token.info = info;
    token.map = [startLine, nextLine];

    const oldParentType = state.parentType;
    state.parentType = 'root';
    state.md.block.tokenize(state, startLine + 1, nextLine);
    state.parentType = oldParentType;

    const close = state.push(`dm_${name}_close`, 'div', -1);
    close.block = true;
    state.line = foundClose ? nextLine + 1 : nextLine;
    return true;
  });

  for (const name of COMPONENTS) {
    md.renderer.rules[`dm_${name}_open`] = (tokens, idx) => renderOpen(name, tokens[idx].info || '');
    md.renderer.rules[`dm_${name}_close`] = () => renderClose(name);
  }
}

function renderOpen(name: string, info: string): string {
  const title = readTitle(info);
  const icon = renderFluentIcon(iconFromInfo(info));
  switch (name) {
    case 'cards': return '<div class="dm-cards">\n';
    case 'card': {
      const image = readAttribute(info, 'image');
      const variant = readAttribute(info, 'variant') || (image ? 'image' : icon ? 'icon' : '');
      const layoutClass = variant === 'horizontal'
        ? ' dm-card-horizontal'
        : variant ? ` dm-card-layout-${escapeHtml(variant)}` : '';
      return `<article class="dm-card${layoutClass}">` +
        (image ? `<img class="dm-card-image" src="${escapeHtml(image)}" alt="${escapeHtml(readAttribute(info, 'alt') || '')}">` : '') +
        (icon ? `<span class="dm-card-icon">${icon}</span>` : '') + '<div class="dm-card-body">\n';
    }
    case 'accordion': return `<section class="dm-accordion"><h3>${escapeHtml(title || 'Frequently asked questions')}</h3>\n`;
    case 'item': return `<details class="dm-accordion-item"><summary>${escapeHtml(title)}<span class="dm-chevron">⌄</span></summary><div class="dm-accordion-body">\n`;
    case 'expandable': return `<details class="dm-expandable"><summary>${escapeHtml(title)}<span class="dm-chevron">⌄</span></summary><div class="dm-expandable-body">\n`;
    case 'columns': return '<div class="dm-columns">\n';
    case 'column': return `<section class="dm-column"><span class="dm-column-icon">${icon || ''}</span>\n`;
    case 'fields': return '<div class="dm-fields">\n';
    case 'field': {
      const type = readAttribute(info, 'type') || 'text';
      const value = readAttribute(info, 'value');
      return `<label class="dm-field"><span>${escapeHtml(title || 'Field')}</span><input type="${escapeHtml(type)}"${value ? ` value="${escapeHtml(value)}"` : ''} readonly></label>\n`;
    }
    case 'frame': return `<figure class="dm-frame"><figcaption><span>${escapeHtml(title || 'Preview')}</span><span class="dm-frame-dots">•••</span></figcaption><div class="dm-frame-content">\n`;
    case 'tree': return '<div class="dm-tree">\n';
    case 'codegroup': return '<div class="dm-tabs dm-codegroup">\n';
    case 'code': return `<div class="dm-tab" data-title="${escapeHtml(title || 'Code')}">\n`;
    default: return '';
  }
}

function renderClose(name: string): string {
  switch (name) {
    case 'cards': case 'columns': case 'fields': case 'tree': return '</div>\n';
    case 'card': return '</div></article>\n';
    case 'accordion': return '</section>\n';
    case 'item': case 'expandable': return '</div></details>\n';
    case 'column': return '</section>\n';
    case 'field': return '</label>\n';
    case 'frame': return '</div></figure>\n';
    case 'codegroup': return '</div>\n';
    case 'code': return '</div>\n';
    default: return '';
  }
}

function readTitle(info: string): string {
  const title = info.replace(/(?:^|\s)(?:icon|image|alt|variant|type|value)=["'][^"']*["']/g, '').trim();
  return title.replace(/^(["'])(.*)\1$/, '$2');
}

function readAttribute(info: string, name: string): string {
  return info.match(new RegExp(`(?:^|\\s)${name}=["']([^"']*)["']`))?.[1] || '';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]!);
}
