/** Small label shown on each page so the rendering method is visible during the discussion. */
export default function RenderBadge({ mode, note }: { mode: 'CSR' | 'SSR' | 'SSG' | 'ISR'; note?: string }) {
  return <span className={`render r-${mode}`} title={note}>{mode}{note ? ` · ${note}` : ''}</span>;
}
