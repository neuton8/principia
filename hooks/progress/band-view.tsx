import type { EngineInterface, RenderInput } from 'claude-code'

import type { Segment } from './layout'
import type { BandLine } from './band'

/**
 * principia plan band: the drawing.
 *
 * - renderBand maps the lines layoutBand returns to Box, Text and Button elements.
 * - A line with a press value draws as a plain Button; the others as a row.
 * - It reads what it is handed and never writes: a press goes to the caller's onPress.
 */

/** Draws the band's lines above the prompt; a press on a row calls onPress with the line's press value. */
export function renderBand(
  $: EngineInterface,
  e: RenderInput<'AbovePrompt'>,
  lines: BandLine[],
  onPress: (press: string) => unknown,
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

  return (
    <Box flexDirection="column">
      {lines.map(line => {
        const { press } = line
        if (press !== undefined) {
          return (
            <Button key={line.key} plain onPress={() => onPress(press)}>
              {texts(line.key, line.segments)}
            </Button>
          )
        }
        return (
          <Box key={line.key} flexDirection="row">
            {texts(line.key, line.segments)}
          </Box>
        )
      })}
    </Box>
  )
}
