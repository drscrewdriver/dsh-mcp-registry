/**
 * Fake slot service for seat tests — injectable {inject, register, entries}.
 *
 * Mirrors the host `dsh-client-ui-slots` surface our seat code rides:
 *   slots.inject(name, mount, label?) -> disposer   (seat declared -> mount() runs)
 *   slots.register(meta, Component)   -> disposer   (the seat registration)
 *   slots.specDynamic(name)           -> spec|undefined  (seat declared?)
 *
 * Every registration is recorded (name/id/key/order/label) so tests can assert
 * identity (row id === main key), order, label-as-function and cleanup.
 */

export interface SlotMeta {
  name: string
  id?: string
  key?: string
  order?: number
  label?: string | (() => string)
  locale?: string
}

export interface Registration {
  seat: string
  meta: SlotMeta
  component: unknown
}

export function createFakeSlots(seats: string[] = []) {
  const present = new Set(seats)
  const entries: Registration[] = []

  const slots = {
    specDynamic(name: string): SlotMeta | undefined {
      return present.has(name) ? { name } : undefined
    },
    inject(name: string, mount: () => unknown, label?: string): () => void {
      void label // inject labels are not asserted by the fake
      if (!present.has(name)) return () => {}
      const result = mount()
      const dispose = typeof result === 'function' ? (result as () => void) : () => {}
      return () => {
        try { dispose() } catch { /* cleanup must not mask the assertion */ }
      }
    },
    register(meta: SlotMeta, component: unknown): () => void {
      const entry: Registration = { seat: meta.name, meta, component }
      entries.push(entry)
      return () => {
        const at = entries.indexOf(entry)
        if (at >= 0) entries.splice(at, 1)
      }
    },
    show(name: string): void { present.add(name) },
    hide(name: string): void { present.delete(name) },
  }

  return {
    slots,
    entries,
    /** Registrations under one seat, in registration order. */
    entriesFor(seat: string): Registration[] {
      return entries.filter((entry) => entry.seat === seat)
    },
    /** Resolve a label that may be a function (host reads `label()` per render). */
    labelOf(entry: Registration): string | undefined {
      const label = entry.meta.label
      return typeof label === 'function' ? label() : label
    },
  }
}

export type FakeSlots = ReturnType<typeof createFakeSlots>