import type { EngineInterface, RenderInput } from 'claude-code'

import { GRID_INDENT } from './layout'
import type { MenuAction, MenuLayout } from './layout'
import type { Segment } from '../progress/layout'

/**
 * principia menu pane: the drawing.
 *
 * - renderMenu maps the layout layoutMenu returns to Box, Text and Button elements.
 * - The tab row shows the active tab as `‹Label›` in the accent colour and the others dim.
 * - Each card is a bordered, dim-framed Box: its title in bold, then its rows. A row of chips
 *   is a grid: `perLine` plain Buttons per line, each in a Box `cell` wide, so the options span
 *   the card (the selected one reads `● label` in bold green); a button row
 *   is a normal Button; any other row is its segment Texts, mapped as in hooks/progress/band-view.tsx.
 * - The dim notes follow the cards.
 * - It never writes: a press goes to the caller's `act`.
 */

export function renderMenu(
  $: EngineInterface,
  e: RenderInput<'Pane'>,
  layout: MenuLayout,
  act: (a: MenuAction) => unknown,
) {
  const { Box, Text, Button } = $.ui.resolve(e)

  const texts = (key: string, segments: Segment[]) =>
    segments.map((seg, i) => (
      <Text
        key={`${key}-${i}`}
        {...(seg.color === undefined ? {} : { color: seg.color })}
        {...(seg.dim ? { dimColor: true } : {})}
        {...(seg.bold ? { weight: 'bold' as const } : {})}
      >
        {seg.text}
      </Text>
    ))

  const row = (r: MenuLayout['cards'][number]['rows'][number]) => {
    if (r.chips !== undefined) {
      const { chips } = r
      const perLine = Math.max(1, r.perLine ?? 1)
      const lines = Array.from({ length: Math.ceil(chips.length / perLine) }, (_, i) => chips.slice(i * perLine, (i + 1) * perLine))
      return (
        <Box key={r.key} flexDirection="column" paddingLeft={GRID_INDENT}>
          {lines.map((line, i) => (
            <Box key={`${r.key}-line-${i}`} flexDirection="row">
              {line.map(chip => (
                <Box key={`${chip.key}-cell`} {...(r.cell === undefined ? {} : { width: r.cell })}>
                  <Button key={chip.key} plain onPress={() => act(chip.action)}>
                    {chip.selected ? (
                      <Text weight="bold" color="success">{`● ${chip.label}`}</Text>
                    ) : (
                      <Text>{`○ ${chip.label}`}</Text>
                    )}
                  </Button>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      )
    }
    if (r.button !== undefined) {
      const { button } = r
      return (
        <Box key={r.key}>
          <Button key={button.key} onPress={() => act(button.action)}>
            {button.label}
          </Button>
        </Box>
      )
    }
    return (
      <Box key={r.key} flexDirection="row">
        {texts(r.key, r.segments)}
      </Box>
    )
  }

  return (
    <Box flexDirection="column">
      <Box key="tabs" flexDirection="row" columnGap={2} marginBottom={1}>
        {layout.tabs.map(tab => (
          <Button key={tab.key} plain onPress={() => act(tab.action)}>
            {tab.selected ? (
              <Text weight="bold" color="claude">{`‹${tab.label}›`}</Text>
            ) : (
              <Text dimColor>{` ${tab.label} `}</Text>
            )}
          </Button>
        ))}
      </Box>
      {layout.cards.map(card => (
        <Box key={card.key} flexDirection="column" width={layout.width} borderStyle="round" borderDimColor paddingX={1}>
          <Text weight="bold">{card.title}</Text>
          {card.rows.map(row)}
        </Box>
      ))}
      {layout.notes.map(row)}
    </Box>
  )
}
