import path from 'node:path';
import type { DocFile, NavItem, PagePaginationLink } from './types.js';
import { formatTitleFromSlug } from './discovery.js';
import { relativePathBetween } from './renderer.js';
import { renderFluentIcon } from './icons.js';

interface TreeNode {
  segment: string;
  title: string;
  order: number;
  outHtmlPath: string;
  doc?: DocFile;
  icon: string;
  collapsed: boolean;
  children: Map<string, TreeNode>;
}

export function buildNavTree(docFiles: DocFile[]): TreeNode[] {
  const rootNodes = new Map<string, TreeNode>();

  // Sort files initially so index files can populate folder nodes before child pages
  const sortedFiles = [...docFiles].sort((a, b) => {
    const aIsIndex = a.filePath.endsWith('index.dm.md') || a.filePath.endsWith('README.dm.md');
    const bIsIndex = b.filePath.endsWith('index.dm.md') || b.filePath.endsWith('README.dm.md');
    if (aIsIndex && !bIsIndex) return -1;
    if (!aIsIndex && bIsIndex) return 1;
    return a.order - b.order;
  });

  for (const doc of sortedFiles) {
    if (doc.slug === '') {
      // Root index
      rootNodes.set('__root__', {
        segment: '',
        title: String(doc.frontmatter.sidebar_label || doc.title),
        order: doc.order,
        outHtmlPath: doc.outHtmlPath,
        doc,
        icon: String(doc.frontmatter.icon || ''),
        collapsed: false,
        children: new Map()
      });
      continue;
    }

    const segments = doc.slug.split('/').filter(Boolean);
    let currentMap = rootNodes;
    let currentNode: TreeNode | null = null;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const isLeaf = i === segments.length - 1;

      let node = currentMap.get(seg);
      if (!node) {
        node = {
          segment: seg,
          title: isLeaf ? String(doc.frontmatter.sidebar_label || doc.title) : formatTitleFromSlug(seg),
          order: isLeaf ? doc.order : 999999,
          outHtmlPath: isLeaf ? doc.outHtmlPath : '',
          doc: isLeaf ? doc : undefined,
          icon: isLeaf ? String(doc.frontmatter.icon || '') : '',
          collapsed: isLeaf && doc.frontmatter.sidebar_collapsed === true,
          children: new Map()
        };
        currentMap.set(seg, node);
      } else if (isLeaf) {
        // If a node was created previously as a folder without a doc, and this leaf is its index
        node.title = String(doc.frontmatter.sidebar_label || doc.title);
        node.order = doc.order;
        node.outHtmlPath = doc.outHtmlPath;
        node.doc = doc;
        node.icon = String(doc.frontmatter.icon || '');
        node.collapsed = doc.frontmatter.sidebar_collapsed === true;
      }

      currentNode = node;
      currentMap = node.children;
    }
  }

  // Helper to resolve folder URLs if they have no direct doc (link to first child)
  function resolveEmptyUrls(node: TreeNode) {
    if (!node.outHtmlPath && node.children.size > 0) {
      const firstChild = Array.from(node.children.values())[0];
      resolveEmptyUrls(firstChild);
      node.outHtmlPath = firstChild.outHtmlPath;
    }
    for (const child of node.children.values()) {
      resolveEmptyUrls(child);
    }
  }

  for (const node of rootNodes.values()) {
    resolveEmptyUrls(node);
  }

  function sortNodes(map: Map<string, TreeNode>): TreeNode[] {
    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.order !== b.order) {
        return a.order - b.order;
      }
      return a.title.localeCompare(b.title);
    });
    for (const item of list) {
      if (item.children.size > 0) {
        item.children = new Map(sortNodes(item.children).map((c) => [c.segment, c]));
      }
    }
    return list;
  }

  return sortNodes(rootNodes);
}

/**
 * Creates the active, relative NavItem tree for a specific page.
 */
export function formatNavForPage(
  tree: TreeNode[],
  currentHtmlPath: string
): NavItem[] {
  function convertNode(node: TreeNode): NavItem {
    const targetUrl = node.outHtmlPath ? relativePathBetween(currentHtmlPath, node.outHtmlPath) : '#';
    const isSelfActive = node.outHtmlPath === currentHtmlPath;

    const childItems: NavItem[] = [];
    let hasActiveChild = false;

    for (const child of node.children.values()) {
      const convertedChild = convertNode(child);
      if (convertedChild.active) {
        hasActiveChild = true;
      }
      childItems.push(convertedChild);
    }

    return {
      title: node.title,
      url: targetUrl,
      active: isSelfActive || hasActiveChild,
      collapsible: childItems.length > 0,
      collapsed: node.collapsed && !hasActiveChild,
      iconHtml: node.icon ? renderFluentIcon(node.icon, 'nav-icon') : '',
      button: node.doc?.frontmatter.sidebar_button === true,
      children: childItems
    };
  }

  return tree.map(convertNode);
}

/**
 * Flattens doc files in depth-first reading order according to the nav tree.
 */
export function getLinearizedDocs(tree: TreeNode[]): DocFile[] {
  const result: DocFile[] = [];
  const seen = new Set<string>();

  function traverse(nodes: TreeNode[]) {
    for (const node of nodes) {
      if (node.doc && !seen.has(node.doc.filePath)) {
        seen.add(node.doc.filePath);
        result.push(node.doc);
      }
      if (node.children.size > 0) {
        traverse(Array.from(node.children.values()));
      }
    }
  }

  traverse(tree);
  return result;
}

export function computePagination(
  docs: DocFile[],
  currentDoc: DocFile
): { prev: PagePaginationLink | null; next: PagePaginationLink | null } {
  const index = docs.findIndex((d) => d.filePath === currentDoc.filePath && d.slug === currentDoc.slug);
  if (index === -1) {
    return { prev: null, next: null };
  }

  const prevDoc = index > 0 ? docs[index - 1] : null;
  const nextDoc = index < docs.length - 1 ? docs[index + 1] : null;

  return {
    prev: prevDoc
      ? {
          title: prevDoc.title,
          url: relativePathBetween(currentDoc.outHtmlPath, prevDoc.outHtmlPath)
        }
      : null,
    next: nextDoc
      ? {
          title: nextDoc.title,
          url: relativePathBetween(currentDoc.outHtmlPath, nextDoc.outHtmlPath)
        }
      : null
  };
}
