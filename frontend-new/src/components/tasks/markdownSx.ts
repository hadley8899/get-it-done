/** Typography for rendered markdown in task descriptions and comments. */
export const markdownSx = {
  overflowWrap: 'anywhere',
  fontSize: '0.95rem',
  lineHeight: 1.6,
  '& > :first-of-type': { mt: 0 },
  '& > :last-child': { mb: 0 },
  '& pre': { overflowX: 'auto', p: 1.5, borderRadius: '8px', bgcolor: 'action.hover' },
  '& code': { fontSize: '0.85em' },
  '& img': { maxWidth: '100%' },
  '& table': { borderCollapse: 'collapse' },
  '& th, & td': { border: '1px solid', borderColor: 'divider', px: 1, py: 0.5 },
  '& blockquote': { borderLeft: '3px solid', borderColor: 'divider', ml: 0, pl: 2, color: 'text.secondary' },
} as const
