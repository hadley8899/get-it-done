import { Box, Stack, Typography } from '@mui/material'

type PreviewCard = { width: string; tag?: string; done?: boolean }

const columns: { name: string; cards: PreviewCard[] }[] = [
  { name: 'To do', cards: [{ width: '80%', tag: '#e08f5f' }, { width: '60%' }] },
  { name: 'In progress', cards: [{ width: '70%', tag: '#f2c14e' }, { width: '85%' }] },
  { name: 'Done', cards: [{ width: '65%', tag: '#7ed6a5', done: true }] },
]

/**
 * Decorative mini board shown on the auth pages; it hints at the product without real data.
 */
export function BoardPreview() {
  return (
    <Stack
      aria-hidden
      direction="row"
      spacing={1.5}
      sx={{
        p: 1.5,
        borderRadius: 3,
        bgcolor: 'rgba(255, 255, 255, 0.1)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        backdropFilter: 'blur(6px)',
        boxShadow: '0 20px 40px rgba(4, 30, 45, 0.25)',
      }}
    >
      {columns.map((column) => (
        <Box key={column.name} sx={{ flex: 1, minWidth: 0, p: 1, borderRadius: 2, bgcolor: 'rgba(8, 40, 56, 0.28)' }}>
          <Typography sx={{ fontSize: 12, fontWeight: 700, mb: 1, color: 'rgba(255, 255, 255, 0.9)' }}>{column.name}</Typography>
          <Stack spacing={0.75}>
            {column.cards.map((card, index) => (
              <Box key={index} sx={{ p: 1, borderRadius: 1.5, bgcolor: 'rgba(255, 255, 255, 0.94)', boxShadow: '0 1px 2px rgba(0, 0, 0, 0.12)' }}>
                {card.tag ? <Box sx={{ width: 28, height: 5, borderRadius: 3, bgcolor: card.tag, mb: 0.75 }} /> : null}
                <Box sx={{ height: 6, width: card.width, borderRadius: 3, bgcolor: card.done ? 'rgba(19, 34, 56, 0.25)' : 'rgba(19, 34, 56, 0.55)' }} />
                <Box sx={{ height: 6, width: '45%', mt: 0.5, borderRadius: 3, bgcolor: 'rgba(19, 34, 56, 0.18)' }} />
              </Box>
            ))}
          </Stack>
        </Box>
      ))}
    </Stack>
  )
}
