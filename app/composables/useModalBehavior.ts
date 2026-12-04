/**
 * What every React modal did by hand: lock body scrolling while open and
 * close on Escape. `canClose` mirrors the "not while saving" guards.
 */
export function useModalBehavior(isOpen: () => boolean, close: () => void, canClose: () => boolean = () => true) {
  const locked = useScrollLock(import.meta.client ? document.body : null)

  watch(isOpen, (open) => {
    locked.value = open
  }, { immediate: true })

  onBeforeUnmount(() => {
    locked.value = false
  })

  onKeyStroke('Escape', () => {
    if (isOpen() && canClose()) close()
  })
}
