const canUseViewTransitions = () => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  if (typeof document.startViewTransition !== 'function') return false
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export const runViewTransition = async (updateFn) => {
  if (!canUseViewTransitions()) {
    return updateFn()
  }
  const transition = document.startViewTransition(async () => {
    await updateFn()
  })
  try {
    await transition.finished
  } catch {
    // Transition aborted by newer update; state already applied
  }
}

export const runThemeTransition = async (updateFn, originEvent = null) => {
  if (!canUseViewTransitions()) {
    return updateFn()
  }

  let x = window.innerWidth - 48
  let y = 32

  if (originEvent && typeof originEvent.clientX === 'number' && typeof originEvent.clientY === 'number' && (originEvent.clientX > 0 || originEvent.clientY > 0)) {
    x = originEvent.clientX
    y = originEvent.clientY
  } else if (originEvent?.currentTarget?.getBoundingClientRect) {
    const rect = originEvent.currentTarget.getBoundingClientRect()
    x = rect.left + rect.width / 2
    y = rect.top + rect.height / 2
  }

  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  const root = document.documentElement
  root.classList.add('theme-transitioning')

  const transition = document.startViewTransition(async () => {
    await updateFn()
  })

  try {
    await transition.ready
    root.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${maxRadius}px at ${x}px ${y}px)`
        ]
      },
      {
        duration: 420,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        pseudoElement: '::view-transition-new(root)'
      }
    )
  } catch {
    // Fallback cleanly if animation is interrupted
  } finally {
    transition.finished.finally(() => {
      root.classList.remove('theme-transitioning')
    })
  }
}
