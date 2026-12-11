import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent, RefObject } from "react"
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  ROOM_FLOATING_POSITION_INSET,
  type RoomFloatingBounds,
  type RoomFloatingPosition,
  clampRoomFloatingPosition,
  loadRoomFloatingPosition,
  roomFloatingPositionFromPixels,
  roomFloatingPositionToPixels,
  saveRoomFloatingPosition,
} from "./room-floating-position"

export type RoomSpeedDialAction = {
  id: string
  label: string
  icon: ReactNode
  onActivate: () => void
  selected?: boolean
  opensDialog?: boolean
  disabled?: boolean
}

type RoomSpeedDialProps = {
  actions: RoomSpeedDialAction[]
  launcherRef: RefObject<HTMLButtonElement | null>
  launcherLabel: string
  closeLabel: string
  cinemaMode?: boolean
  hidden?: boolean
}

type DragState = {
  pointerId: number
  startX: number
  startY: number
  startLeft: number
  startTop: number
  moved: boolean
}

const LAUNCHER_SIZE = 52
const DRAG_THRESHOLD = 4
const DRAG_KEY_STEP = 16
const DRAG_CLICK_SUPPRESSION_MS = 250
const MENU_GAP = 12
const MENU_MIN_HEIGHT = 52

function initialBounds(): RoomFloatingBounds {
  return {
    viewportWidth: typeof window === "undefined" ? 1024 : window.innerWidth,
    viewportHeight: typeof window === "undefined" ? 768 : window.innerHeight,
    elementWidth: LAUNCHER_SIZE,
    elementHeight: LAUNCHER_SIZE,
  }
}

function parseInset(value: string | undefined): number {
  const parsed = Number.parseFloat(value ?? "")
  return Number.isFinite(parsed) ? parsed : ROOM_FLOATING_POSITION_INSET
}

export function RoomSpeedDial({
  actions,
  launcherRef,
  launcherLabel,
  closeLabel,
  cinemaMode = false,
  hidden = false,
}: RoomSpeedDialProps) {
  const [open, setOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [position, setPosition] = useState<RoomFloatingPosition>(() => loadRoomFloatingPosition())
  const [bounds, setBounds] = useState<RoomFloatingBounds>(initialBounds)
  const [menuPlacement, setMenuPlacement] = useState<"above" | "below">(() =>
    position.y < 0.45 ? "below" : "above",
  )
  const [menuLeftOffset, setMenuLeftOffset] = useState(0)
  const [menuMaxHeight, setMenuMaxHeight] = useState<number | null>(null)
  const actionsId = useId()
  const dragHintId = useId()
  const firstActionRef = useRef<HTMLButtonElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  const speedDialRef = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)
  const dragRef = useRef<DragState | null>(null)
  const boundsRef = useRef(bounds)
  const suppressClickRef = useRef(false)
  const suppressClickTimerRef = useRef<number | null>(null)

  boundsRef.current = bounds

  const actionSignature = useMemo(
    () =>
      actions
        .map(({ id, label, disabled }) => `${id}\u0000${label}\u0000${disabled ? "disabled" : ""}`)
        .join("\u0001"),
    [actions],
  )

  const dismiss = useCallback(() => setOpen(false), [])

  const updatePosition = useCallback((next: RoomFloatingPosition) => {
    const clamped = clampRoomFloatingPosition(next, boundsRef.current)
    setPosition((previous) =>
      previous.x === clamped.x && previous.y === clamped.y ? previous : clamped,
    )
    saveRoomFloatingPosition(clamped)
  }, [])

  const measureViewport = useCallback(() => {
    if (typeof window === "undefined") return
    const launcher = launcherRef.current
    if (!launcher) return

    const layerStyle = layerRef.current ? getComputedStyle(layerRef.current) : null
    const visualViewport = window.visualViewport
    const viewportWidth =
      visualViewport?.width || window.innerWidth || document.documentElement.clientWidth
    const viewportHeight =
      visualViewport?.height || window.innerHeight || document.documentElement.clientHeight
    const launcherRect = launcher.getBoundingClientRect()

    const nextBounds: RoomFloatingBounds = {
      viewportWidth,
      viewportHeight,
      elementWidth: launcherRect.width || LAUNCHER_SIZE,
      elementHeight: launcherRect.height || LAUNCHER_SIZE,
      safeArea: {
        top: parseInset(layerStyle?.paddingTop),
        right: parseInset(layerStyle?.paddingRight),
        bottom: parseInset(layerStyle?.paddingBottom),
        left: parseInset(layerStyle?.paddingLeft),
      },
    }
    boundsRef.current = nextBounds
    setBounds((previous) =>
      JSON.stringify(previous) === JSON.stringify(nextBounds) ? previous : nextBounds,
    )
  }, [launcherRef])

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-measure viewport insets after mode changes.
  useLayoutEffect(() => {
    if (hidden) return
    measureViewport()
    let resizeFrame: number | null = null
    const onViewportResize = () => {
      if (resizeFrame !== null) window.cancelAnimationFrame(resizeFrame)
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = null
        measureViewport()
      })
    }
    window.addEventListener("resize", onViewportResize)
    window.visualViewport?.addEventListener("resize", onViewportResize)
    window.visualViewport?.addEventListener("scroll", onViewportResize)
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onViewportResize)
    if (observer && layerRef.current) observer.observe(layerRef.current)
    return () => {
      if (resizeFrame !== null) window.cancelAnimationFrame(resizeFrame)
      window.removeEventListener("resize", onViewportResize)
      window.visualViewport?.removeEventListener("resize", onViewportResize)
      window.visualViewport?.removeEventListener("scroll", onViewportResize)
      observer?.disconnect()
    }
  }, [cinemaMode, hidden, measureViewport])

  const pixels = useMemo(() => roomFloatingPositionToPixels(position, bounds), [bounds, position])
  const effectivePosition = roomFloatingPositionFromPixels(pixels, bounds)

  // biome-ignore lint/correctness/useExhaustiveDependencies: action labels and open state change the measured DOM geometry.
  useLayoutEffect(() => {
    if (hidden || typeof window === "undefined") {
      setMenuLeftOffset(0)
      return
    }
    const speedDial = speedDialRef.current
    if (!speedDial) return
    const menu = speedDial.querySelector<HTMLElement>(".room-speed-dial-actions")
    if (!menu) return

    let measureFrame: number | null = null
    const measureMenu = () => {
      const menuWidth = menu.getBoundingClientRect().width
      const menuStyle = window.getComputedStyle(menu)
      const paddingLeft = Number.parseFloat(menuStyle.paddingLeft) || 0
      const paddingRight = Number.parseFloat(menuStyle.paddingRight) || 0
      const leftInset = Math.max(ROOM_FLOATING_POSITION_INSET, bounds.safeArea?.left ?? 0)
      const rightInset = Math.max(ROOM_FLOATING_POSITION_INSET, bounds.safeArea?.right ?? 0)
      const preferredLeft =
        effectivePosition.x < 0.3
          ? pixels.left - paddingLeft
          : pixels.left + bounds.elementWidth - menuWidth + paddingRight
      const menuLeft = Math.max(
        leftInset - paddingLeft,
        Math.min(preferredLeft, bounds.viewportWidth - rightInset - menuWidth + paddingRight),
      )
      const nextMenuLeftOffset = menuLeft - pixels.left
      setMenuLeftOffset((previous) =>
        previous === nextMenuLeftOffset ? previous : nextMenuLeftOffset,
      )

      const topInset = Math.max(ROOM_FLOATING_POSITION_INSET, bounds.safeArea?.top ?? 0)
      const bottomInset = Math.max(ROOM_FLOATING_POSITION_INSET, bounds.safeArea?.bottom ?? 0)
      const viewportHeight =
        window.visualViewport?.height || window.innerHeight || bounds.viewportHeight
      const aboveAvailable = Math.max(0, pixels.top - topInset - MENU_GAP)
      const belowAvailable = Math.max(
        0,
        viewportHeight - pixels.top - bounds.elementHeight - bottomInset - MENU_GAP,
      )
      const preferredPlacement = effectivePosition.y < 0.45 ? "below" : "above"
      const placement =
        preferredPlacement === "above" &&
        aboveAvailable < MENU_MIN_HEIGHT &&
        belowAvailable > aboveAvailable
          ? "below"
          : preferredPlacement === "below" &&
              belowAvailable < MENU_MIN_HEIGHT &&
              aboveAvailable > belowAvailable
            ? "above"
            : preferredPlacement
      setMenuPlacement((previous) => (previous === placement ? previous : placement))
      const nextMenuMaxHeight = Math.max(
        MENU_MIN_HEIGHT,
        placement === "above" ? aboveAvailable : belowAvailable,
      )
      setMenuMaxHeight((previous) =>
        previous === nextMenuMaxHeight ? previous : nextMenuMaxHeight,
      )
    }

    const scheduleMeasure = () => {
      if (measureFrame !== null) window.cancelAnimationFrame(measureFrame)
      measureFrame = window.requestAnimationFrame(() => {
        measureFrame = null
        measureMenu()
      })
    }

    measureMenu()
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleMeasure)
    observer?.observe(menu)
    return () => {
      if (measureFrame !== null) window.cancelAnimationFrame(measureFrame)
      observer?.disconnect()
    }
  }, [
    actionSignature,
    bounds,
    effectivePosition.x,
    effectivePosition.y,
    hidden,
    open,
    pixels.left,
    pixels.top,
  ])

  useEffect(() => {
    if (!hidden) return
    dragRef.current = null
    setDragging(false)
    setOpen(false)
  }, [hidden])

  useEffect(() => {
    if (!open || hidden) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        dismiss()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [dismiss, hidden, open])

  useEffect(() => {
    if (hidden) return
    if (open) {
      wasOpen.current = true
      firstActionRef.current?.focus()
      return
    }
    if (wasOpen.current) {
      wasOpen.current = false
      launcherRef.current?.focus()
    }
  }, [hidden, launcherRef, open])

  useEffect(
    () => () => {
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current)
      }
    },
    [],
  )

  const suppressNextClick = useCallback(() => {
    suppressClickRef.current = true
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current)
    }
    suppressClickTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false
      suppressClickTimerRef.current = null
    }, DRAG_CLICK_SUPPRESSION_MS)
  }, [])

  const clearClickSuppression = useCallback(() => {
    suppressClickRef.current = false
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current)
      suppressClickTimerRef.current = null
    }
  }, [])

  const beginDrag = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return
      clearClickSuppression()
      const { left, top } = event.currentTarget.getBoundingClientRect()
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startLeft: left,
        startTop: top,
        moved: false,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    [clearClickSuppression],
  )

  const moveDrag = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== event.pointerId) return
      const deltaX = event.clientX - drag.startX
      const deltaY = event.clientY - drag.startY
      if (!drag.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return
      drag.moved = true
      if (open) dismiss()
      setDragging(true)
      updatePosition(
        roomFloatingPositionFromPixels(
          { left: drag.startLeft + deltaX, top: drag.startTop + deltaY },
          boundsRef.current,
        ),
      )
    },
    [dismiss, open, updatePosition],
  )

  const endDrag = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== event.pointerId) return
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      dragRef.current = null
      setDragging(false)
      if (drag.moved) suppressNextClick()
    },
    [suppressNextClick],
  )

  const nudge = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      clearClickSuppression()
      const delta = DRAG_KEY_STEP * (event.shiftKey ? 2 : 1)
      const changes: Record<string, { left: number; top: number }> = {
        ArrowLeft: { left: -delta, top: 0 },
        ArrowRight: { left: delta, top: 0 },
        ArrowUp: { left: 0, top: -delta },
        ArrowDown: { left: 0, top: delta },
      }
      const change = changes[event.key]
      if (!change) return
      event.preventDefault()
      const { left, top } = event.currentTarget.getBoundingClientRect()
      updatePosition(
        roomFloatingPositionFromPixels(
          { left: left + change.left, top: top + change.top },
          boundsRef.current,
        ),
      )
    },
    [clearClickSuppression, updatePosition],
  )

  const visibilityDelay = `${Math.max(0, actions.length - 1) * 45 + 260}ms`
  const menuSide = effectivePosition.x < 0.3 ? "right" : "left"
  const speedDialStyle = {
    left: `${pixels.left}px`,
    top: `${pixels.top}px`,
    right: "auto",
    bottom: "auto",
    "--room-speed-dial-action-count": actions.length,
    "--room-speed-dial-hide-delay": visibilityDelay,
    "--room-speed-dial-action-max-height":
      menuMaxHeight === null ? undefined : `${menuMaxHeight}px`,
    "--room-speed-dial-menu-left-offset": `${menuLeftOffset}px`,
  } as CSSProperties

  if (hidden || typeof document === "undefined" || !document.body) return null

  return createPortal(
    <div ref={layerRef} className="room-speed-dial-layer">
      <div
        aria-hidden="true"
        data-open={open ? "true" : "false"}
        className="room-speed-dial-backdrop"
        onPointerDown={(event) => {
          event.preventDefault()
          dismiss()
        }}
      />
      <div
        ref={speedDialRef}
        className="room-speed-dial"
        data-dragging={dragging ? "true" : "false"}
        data-menu-placement={menuPlacement}
        data-menu-side={menuSide}
        data-open={open ? "true" : "false"}
        style={speedDialStyle}
      >
        <ul
          id={actionsId}
          className="room-speed-dial-actions"
          aria-label={launcherLabel}
          aria-hidden={!open}
          inert={!open}
        >
          {actions.map((action, index) => (
            <li key={action.id}>
              <button
                ref={index === 0 ? firstActionRef : undefined}
                type="button"
                className="room-speed-dial-action"
                style={{ "--room-speed-dial-action-index": index } as CSSProperties}
                aria-label={action.label}
                aria-pressed={action.selected}
                aria-haspopup={action.opensDialog ? "dialog" : undefined}
                disabled={action.disabled}
                title={action.label}
                onClick={() => {
                  if (action.disabled) return
                  action.onActivate()
                  dismiss()
                }}
              >
                <span className="room-speed-dial-label" aria-hidden="true">
                  {action.label}
                </span>
                <span className="room-speed-dial-icon" aria-hidden="true">
                  {action.icon}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <span id={dragHintId} className="room-speed-dial-hint">
          可拖动按钮或使用方向键移动；按 Enter 或空格打开快捷菜单。
        </span>
        <button
          ref={launcherRef}
          type="button"
          className="room-speed-dial-launcher"
          data-dragging={dragging ? "true" : "false"}
          aria-label={open ? closeLabel : launcherLabel}
          aria-describedby={dragHintId}
          aria-controls={actionsId}
          aria-expanded={open}
          onClick={(event) => {
            if (suppressClickRef.current && event.detail !== 0) {
              event.preventDefault()
              suppressClickRef.current = false
              return
            }
            clearClickSuppression()
            setOpen((current) => !current)
          }}
          onKeyDown={nudge}
          onPointerDown={beginDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </div>,
    document.body,
  )
}
