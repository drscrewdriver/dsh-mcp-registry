/**
 * dsh-mcp-registry — mount/root constraints shared with the panel theme (0.3.94 slice).
 *
 * The panel is mounted through a `.mcr_mount` wrapper. Unless that wrapper fills the
 * host panel, `.mcr_root`'s height resolves against its content, so `.mcr_scroll`'s
 * clientHeight equals its scrollHeight and no internal overflow ever fires — the
 * host's own `overflow:hidden` then clips the market instead of letting it scroll.
 *
 * Keeping the two rules in their own module gives the slice one source file to mirror:
 * `src/client/theme.ts` already owns the 0.3.51 panel sheet and must not be re-mapped.
 */

/** Mount + root rules spliced in front of the panel sheet. */
export const MOUNT_SHEET: readonly string[] = [
  ".mcr_mount{box-sizing:border-box;display:flex;flex-direction:column;flex:1 1 0%;min-width:0;min-height:0;height:100%;width:100%}",
  ".mcr_root{box-sizing:border-box;container-type:inline-size;display:flex;flex-direction:column;min-height:0;flex:1 1 auto;height:auto;max-height:100%;overflow:hidden;gap:8px;padding:12px 14px;color:var(--dsw-alias-label-primary,inherit);background:var(--dsw-alias-bg-base,transparent);font:inherit;font-size:13px;line-height:1.5}",
]
