/**
 * The original Blocks mark (blocks/blocks src/assets/images/favicon.png).
 * Decorative: it always sits beside text that names its link.
 */
export function BlocksLogo({ size }: { size: number }) {
  // biome-ignore lint/performance/noImgElement: a 200px PNG served as it is
  return <img className="blocks-logo" src="/blocks-logo.png" alt="" width={size} height={size} />
}
