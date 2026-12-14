/** 顶栏右边一朵细线莲花，只用一根发丝线画，跟着字的颜色走 */
export function LotusMark() {
  return (
    <svg className="gl-mark" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 6.5c-2.6 3.4-3.2 8.3 0 13.5 3.2-5.2 2.6-10.1 0-13.5z" />
      <path d="M16 20c-1.6-4.6-4.6-7.6-8.4-8.6.2 4.4 3.4 7.8 8.4 8.6z" />
      <path d="M16 20c1.6-4.6 4.6-7.6 8.4-8.6-.2 4.4-3.4 7.8-8.4 8.6z" />
      <path d="M16 20.2c-3.4-1.3-7.2-1.4-10.6.4 3.2 2 7.2 1.8 10.6-.4z" />
      <path d="M16 20.2c3.4-1.3 7.2-1.4 10.6.4-3.2 2-7.2 1.8-10.6-.4z" />
      <path d="M9 24.6h14M12 26.8h8" opacity=".55" />
    </svg>
  )
}
