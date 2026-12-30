import ts from 'typescript';
import type { Plugin } from 'vite';

export type Translations = Record<string, string>;
type Visit = (text: string) => string;

const javascript = /\.[cm]?[jt]sx?$/;
const quotedAttribute = /\b(aria-label|placeholder|content|alt|title)=("([^"]*)"|'([^']*)')/gi;

function visitHtml(html: string, visit: Visit) {
  return html.replace(/<(?:script|style)\b[^>]*>[\s\S]*?<\/(?:script|style)>|<!--[\s\S]*?-->|<[^>]+>|[^<]+/gi, fragment => {
    if (/^<(?:script|style)\b|^<!--/i.test(fragment)) return fragment;
    if (fragment.startsWith('<')) {
      return fragment.replace(quotedAttribute, (attribute, name, _quote, double, single) => {
        const value = double ?? single;
        const translated = visit(value);
        return translated === value ? attribute : name + '="' + escapeHtml(translated) + '"';
      });
    }
    const translated = visit(fragment);
    return translated === fragment ? fragment : escapeHtml(translated);
  });
}

function escapeHtml(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function jsxText(raw: string) {
  const lines = raw.split(/\r?\n/);
  return lines.map((line, index) => {
    const spaces = line.replace(/\t/g, ' ');
    return index === 0 ? (lines.length === 1 ? spaces : spaces.trimEnd()) :
      index === lines.length - 1 ? spaces.trimStart() : spaces.trim();
  }).filter(Boolean).join(' ');
}

export function visitSource(file: string, content: string, visit: Visit) {
  if (file.endsWith('.html')) return visitHtml(content, visit);
  if (!javascript.test(file)) return content;
  const sourceFile = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
  const edits: { start: number; end: number; replacement: string }[] = [];
  function edit(node: ts.Node, value: string, replacement: (text: string) => string) {
    const translated = visit(value);
    if (translated !== value) edits.push({ start: node.getStart(sourceFile), end: node.getEnd(), replacement: replacement(translated) });
  }
  function walk(node: ts.Node) {
    if (ts.isJsxText(node)) {
      const value = jsxText(node.getFullText(sourceFile));
      const translated = visit(value);
      if (translated !== value) edits.push({ start: node.pos, end: node.end, replacement: '{' + JSON.stringify(translated) + '}' });
    } else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const original = node.getText(sourceFile);
      const suffixLength = ts.isTemplateTail(node) ? 1 : 2;
      edit(node, node.text, text => original[0] + text.replace(/[\\`]/g, '\\$&').replaceAll('${', '\\${') + original.slice(-suffixLength));
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const attribute = ts.isJsxAttribute(node.parent);
      edit(node, node.text, text => attribute ? '{' + JSON.stringify(text) + '}' : JSON.stringify(text));
    }
    ts.forEachChild(node, walk);
  }
  walk(sourceFile);
  return edits.sort((a, b) => b.start - a.start).reduce(
    (result, edit) => result.slice(0, edit.start) + edit.replacement + result.slice(edit.end), content,
  );
}

export function messageKey(text: string) {
  return text.trim();
}

export function translateSource(file: string, source: string, translations: Translations) {
  return visitSource(file, source, text => {
    const key = messageKey(text);
    if (!key || !Object.hasOwn(translations, key)) return text;
    return text.slice(0, text.indexOf(key)) + translations[key] + text.slice(text.indexOf(key) + key.length);
  });
}

export function englishAssets(translations: Translations): Plugin {
  return {
    name: 'vitruvian-english-assets',
    enforce: 'pre',
    transform(source, file) {
      const path = file.replaceAll('\\', '/');
      if (!path.includes('/src/') || path.includes('/node_modules/') || path.endsWith('/caseMatching.ts')) return;
      // These players own both dictionaries and let the user switch in place.
      if (path.includes('/src/systems/pathology/') || /\/src\/models\/(?:knee-osteoarthritis|bicuspid-aortic-valve|common-cold|slow-transit-constipation|acute-appendicitis|carpal-tunnel-syndrome|pairedSpecimens|osteoporosis|lateral-elbow-tendinopathy|acne-vulgaris)\//.test(path)
        || path.endsWith('/src/models/dental-caries/viewer.ts')) return;
      return translateSource(file, source, translations);
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, { filename }) {
        return translateSource(filename, html, translations).replace(/<html lang="tr"/, '<html lang="en"');
      },
    },
  };
}
