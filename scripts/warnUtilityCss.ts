// Warns (never fails) when a Svelte <style> block adds CSS that a Tailwind/UnoCSS utility class could express.
// Declarations recorded in the baseline file are existing CSS and stay quiet.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse, type AST } from 'svelte/compiler'

const utilityProperties = new Set([
  'display', 'position', 'top', 'right', 'bottom', 'left', 'inset', 'z-index',
  'flex', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis',
  'align-items', 'align-content', 'align-self', 'justify-content', 'justify-items', 'justify-self',
  'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row',
  'gap', 'row-gap', 'column-gap',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
  'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align',
  'color', 'background', 'background-color', 'opacity',
  'border', 'border-width', 'border-style', 'border-color',
  'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius',
  'overflow', 'overflow-x', 'overflow-y', 'white-space', 'text-overflow',
  'cursor', 'pointer-events', 'user-select', 'box-sizing', 'object-fit', 'visibility'
])

type UtilityWarning = { declaration: AST.CSS.Declaration, key: string }

// Only plain class, element, and id selectors (possibly combined, like .tab.active) map cleanly to classes on the element.
function hasOnlySimpleSelectors (selectorList: AST.CSS.SelectorList) {
  return selectorList.children.every(complexSelector =>
    complexSelector.children.length === 1 &&
    complexSelector.children[0].selectors.every(selector =>
      ['ClassSelector', 'TypeSelector', 'IdSelector'].includes(selector.type)))
}

// Values built from CSS variables or calculations have no direct utility equivalent.
function hasUtilityEquivalent (declaration: AST.CSS.Declaration) {
  return utilityProperties.has(declaration.property) &&
    !/var\(|calc\(|clamp\(|min\(|max\(|gradient\(|!important/.test(declaration.value)
}

// Keyed by file, selector, and declaration instead of line, so unrelated edits don't resurface old warnings.
function collectWarnings (children: AST.CSS.Block['children'], path: string, source: string, warnings: UtilityWarning[]) {
  for (const child of children) {
    if (child.type === 'Atrule') {
      if (child.name === 'media' && child.block) collectWarnings(child.block.children, path, source, warnings)
    } else if (child.type === 'Rule') {
      const selector = source.slice(child.prelude.start, child.prelude.end).replace(/\s+/g, ' ')
      const warnHere = hasOnlySimpleSelectors(child.prelude)
      for (const blockChild of child.block.children) {
        if (blockChild.type === 'Declaration') {
          if (warnHere && hasUtilityEquivalent(blockChild)) {
            const declarationText = blockChild.property + ': ' + blockChild.value.replace(/\s+/g, ' ')
            warnings.push({ declaration: blockChild, key: [path, selector, declarationText].join(' | ') })
          }
        } else {
          collectWarnings([blockChild], path, source, warnings)
        }
      }
    }
  }
}

const baselineCounts = new Map<string, number>()
for (const key of readFileSync('scripts/utilityCssBaseline.txt', 'utf8').split('\n').filter(Boolean)) {
  baselineCounts.set(key, (baselineCounts.get(key) ?? 0) + 1)
}

const svelteFiles = readdirSync('src', { recursive: true })
  .map(String)
  .filter(file => file.endsWith('.svelte'))
  .sort()

let warningCount = 0
for (const file of svelteFiles) {
  const path = join('src', file)
  const source = readFileSync(path, 'utf8')
  const stylesheet = parse(source, { modern: true }).css
  if (!stylesheet) continue
  const warnings: UtilityWarning[] = []
  collectWarnings(stylesheet.children, path, source, warnings)
  for (const { declaration, key } of warnings) {
    const baselineCount = baselineCounts.get(key) ?? 0
    if (baselineCount > 0) {
      baselineCounts.set(key, baselineCount - 1)
      continue
    }
    const line = source.slice(0, declaration.start).split('\n').length
    console.log(path + ':' + line + ': warning: "' + declaration.property + ': ' + declaration.value + '" could be a utility class')
    warningCount++
  }
}
if (warningCount > 0) console.log(warningCount + ' new <style> declarations could be utility classes')
