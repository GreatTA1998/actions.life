// Warns (never fails) when a Svelte <style> block sets a property that a Tailwind/UnoCSS utility class could set.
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

function collectWarnings (children: AST.CSS.Block['children'], warnings: AST.CSS.Declaration[]) {
  for (const child of children) {
    if (child.type === 'Atrule') {
      if (child.name === 'media' && child.block) collectWarnings(child.block.children, warnings)
    } else if (child.type === 'Rule') {
      const warnHere = hasOnlySimpleSelectors(child.prelude)
      for (const blockChild of child.block.children) {
        if (blockChild.type === 'Declaration') {
          if (warnHere && hasUtilityEquivalent(blockChild)) warnings.push(blockChild)
        } else {
          collectWarnings([blockChild], warnings)
        }
      }
    }
  }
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
  const warnings: AST.CSS.Declaration[] = []
  collectWarnings(stylesheet.children, warnings)
  for (const warning of warnings) {
    const line = source.slice(0, warning.start).split('\n').length
    console.log(path + ':' + line + ': warning: "' + warning.property + ': ' + warning.value + '" could be a utility class')
  }
  warningCount += warnings.length
}
if (warningCount > 0) console.log(warningCount + ' <style> declarations could be utility classes')
