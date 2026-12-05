import type { EngineInterface, RenderInput } from 'claude-code'

import type { Segment } from '../progress/layout'
import { PILL_LEAD } from './model'

/**
 * principia status row: the drawing.
 *
 * - renderRow draws the one line layoutRow returns, then the background pill and the menu tab, both
 *   plain buttons, on the same row.
 * - The line's texts cut at the edge rather than wrap, and the pill and the tab never shrink, so a
 *   width the engine gives that is narrower than the model counted still draws one row.
 * - It reads what it is handed and never writes: a press goes to the caller's onTab / onPill.
 */

export function renderRow(
  $: EngineInterface,
  e: RenderInput<'PromptHint'>,
  line: Segment[],
  tabLabel: string,
  pill: string | null,
  onTab: () => unknown,
  onPill: () => unknown,
) {
  const { Box, Text, Button } = $.ui.resolve(e)

  const texts = (key: string, segments: Segment[]) =>
    segments.map((seg, i) => (
      <Text
        key={`${key}-${i}`}
        {...(seg.color === undefined ? {} : { color: seg.color })}
        {...(seg.dim ? { dimColor: true } : {})}
        {...(seg.bold ? { weight: 'bold' as const } : {})}
        wrap="truncate-end"
      >
        {seg.text}
      </Text>
    ))

  return (
    <Box flexDirection="row">
      {texts('row', line)}
      {pill === null ? null : (
        <Box key="pill-box" flexDirection="row" flexShrink={0}>
          {line.length > 0 ? <Text dimColor>{PILL_LEAD}</Text> : null}
          <Button key="principia-pill" plain onPress={onPill}>
            <Text dimColor>{pill}</Text>
          </Button>
        </Box>
      )}
      <Box key="tab-box" flexShrink={0}>
        <Button key="principia-tab" plain onPress={onTab}>
          <Text>{' ' + tabLabel}</Text>
        </Button>
      </Box>
    </Box>
  )
}
