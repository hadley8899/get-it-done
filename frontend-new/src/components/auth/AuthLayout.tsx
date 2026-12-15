import { Box, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { CheckRounded, TaskAltRounded } from '@mui/icons-material'
import { useEffect, type ReactNode } from 'react'
import { BOARD_BACKGROUND_PRESETS } from '@/components/boards/boardBackgrounds'
import { BoardPreview } from '@/components/auth/BoardPreview'

const brandGradient = BOARD_BACKGROUND_PRESETS.find((preset) => preset.key === 'ocean')?.css

const highlights = ['Boards and lists for every workspace', 'Tasks, comments and attachments in one place', 'A shared knowledgebase for your team']

function BrandMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: '10px',
          display: 'grid',
          placeItems: 'center',
          bgcolor: inverted ? 'rgba(255, 255, 255, 0.18)' : 'primary.main',
          color: inverted ? '#fff' : 'primary.contrastText',
          border: inverted ? '1px solid rgba(255, 255, 255, 0.3)' : 'none',
        }}
      >
        <TaskAltRounded sx={{ fontSize: 22 }} />
      </Box>
      <Typography sx={{ fontWeight: 800, fontSize: 19, letterSpacing: '-0.01em', color: inverted ? '#fff' : 'text.primary' }}>
        Get It Done
      </Typography>
    </Stack>
  )
}

/**
 * Split-screen shell for the signed-out pages: a branded panel on the left (hidden on small
 * screens) and the form on the right.
 */
export function AuthLayout({
  title,
  description,
  documentTitle,
  footer,
  children,
}: {
  title: string
  description?: string
  documentTitle?: string
  footer?: ReactNode
  children: ReactNode
}) {
  useEffect(() => {
    document.title = `${documentTitle ?? title} · Get It Done`
  }, [documentTitle, title])

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.1fr) minmax(0, 1fr)' } }}>
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          position: 'relative',
          overflow: 'hidden',
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: { md: 5, lg: 7 },
          color: '#fff',
          background: brandGradient,
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 85% 10%, rgba(255,255,255,0.18), transparent 40%), radial-gradient(circle at 10% 90%, rgba(0,0,0,0.18), transparent 45%)',
          }}
        />
        <Box sx={{ position: 'relative' }}>
          <BrandMark inverted />
        </Box>

        <Stack spacing={4} sx={{ position: 'relative', maxWidth: 520 }}>
          <Stack spacing={1.5}>
            <Typography component="p" sx={{ fontSize: { md: 34, lg: 40 }, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.02em' }}>
              Plan the work.
              <br />
              Get it done.
            </Typography>
            <Typography sx={{ fontSize: 17, color: 'rgba(255, 255, 255, 0.82)', maxWidth: 440 }}>
              Organise your team's tasks on boards, keep knowledge in one place and see what needs doing next.
            </Typography>
          </Stack>
          <BoardPreview />
          <Stack spacing={1.25}>
            {highlights.map((item) => (
              <Stack key={item} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                <Box sx={{ width: 22, height: 22, borderRadius: '50%', bgcolor: 'rgba(255, 255, 255, 0.2)', display: 'grid', placeItems: 'center' }}>
                  <CheckRounded sx={{ fontSize: 15 }} />
                </Box>
                <Typography sx={{ fontSize: 15, color: 'rgba(255, 255, 255, 0.92)' }}>{item}</Typography>
              </Stack>
            ))}
          </Stack>
        </Stack>

        <Typography sx={{ position: 'relative', fontSize: 13, color: 'rgba(255, 255, 255, 0.65)' }}>
          © {new Date().getFullYear()} Get It Done
        </Typography>
      </Box>

      <Box
        component="main"
        sx={(theme) => ({
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 2.5, sm: 4 },
          py: { xs: 5, md: 6 },
          bgcolor: 'background.default',
          backgroundImage: {
            xs: `radial-gradient(circle at 50% 0%, ${alpha(theme.palette.primary.main, 0.12)}, transparent 55%)`,
            md: 'none',
          },
        })}
      >
        <Stack spacing={4} sx={{ width: '100%', maxWidth: 420 }}>
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            <BrandMark />
          </Box>
          <Stack spacing={1}>
            <Typography variant="h1" component="h1">
              {title}
            </Typography>
            {description ? <Typography color="text.secondary">{description}</Typography> : null}
          </Stack>
          {children}
          {footer ? <Box>{footer}</Box> : null}
        </Stack>
      </Box>
    </Box>
  )
}
