import { Alert, Status } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useBaiduPlayback } from "@/features/baidu/use-baidu-playback"
import { DanmakuFeature } from "@/features/danmaku/danmaku-feature"
import { PlayerStage } from "@/features/player/player-stage"
import { RoomControls } from "@/features/room/room-controls"
import { t } from "houkago-kyoushitsu-core/i18n"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { ChatPanel } from "./chat-panel"
import { QueuePanel } from "./queue-panel"
import { roomConnectionLabel } from "./room-connection-label"
import type { RoomRuntime, RoomState } from "./room-runtime"

const initials = new Intl.Segmenter(undefined, { granularity: "grapheme" })

function WatchingStatus({ state }: { state: RoomState }) {
  const { members, connection, playback } = state
  const previous = useRef(members)
  const [arrival, setArrival] = useState("")
  useEffect(() => {
    const before = previous.current
    previous.current = connection === "open" ? members : []
    if (connection !== "open" || !before.length) {
      setArrival("")
      return
    }
    const added = members.filter((member) => !before.some((other) => other.id === member.id))
    if (added.length)
      setArrival(added.length === 1 ? "有同伴加入了部室" : `${added.length} 位同伴加入了部室`)
  }, [members, connection])
  useEffect(() => {
    if (!arrival) return
    const timer = window.setTimeout(() => setArrival(""), 4000)
    return () => window.clearTimeout(timer)
  }, [arrival])
  return (
    <span className="card-kicker" aria-live="polite">
      {t("joueiChuu")}
      {arrival
        ? ` · ${arrival}`
        : connection === "open" && playback && !playback.isPlaying
          ? " · 已暂停"
          : ""}
    </span>
  )
}

export function RoomContents({ room }: { room: RoomRuntime }) {
  const state = useSyncExternalStore(room.subscribe, room.getSnapshot)
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle")
  const [cinemaMode, setCinemaMode] = useState(false)
  const [playerFullscreen, setPlayerFullscreen] = useState(false)
  const [mediaTime, setMediaTime] = useState(0)
  const [overlayContainer, setOverlayContainer] = useState<HTMLElement | null>(null)
  const [composerContainer, setComposerContainer] = useState<HTMLElement | null>(null)
  const [danmakuControlsContainer, setDanmakuControlsContainer] = useState<HTMLElement | null>(null)
  const [danmakuSettingsContainer, setDanmakuSettingsContainer] = useState<HTMLElement | null>(null)
  const [controlsShown, setControlsShown] = useState(true)
  const [railTab, setRailTab] = useState<"chat" | "danmaku" | "members">("chat")
  const entered = state.admission === "entered"
  const canQueue = room.can("playlist")
  const current = state.current ?? state.queue.find((item) => item.id === state.currentId) ?? null
  const baidu = useBaiduPlayback(room.roomId, entered ? current : null)
  const isBaidu = current?.provider?.kind === "baidu"
  const fingerprint = useCallback(
    async (item: NonNullable<typeof current>) =>
      current?.id === item.id ? baidu.fingerprint : null,
    [current?.id, baidu.fingerprint],
  )

  // biome-ignore lint/correctness/useExhaustiveDependencies: current identity resets local cinema and danmaku time.
  useEffect(() => {
    setMediaTime(0)
    setCinemaMode(false)
  }, [current?.id])

  // Night surface is scoped to the room workspace so body portals inherit it too.
  useEffect(() => {
    const root = document.documentElement
    root.dataset.surface = "night"
    return () => {
      delete root.dataset.surface
    }
  }, [])

  useEffect(() => {
    if (copyState !== "copied") return
    const timer = window.setTimeout(() => setCopyState("idle"), 4000)
    return () => window.clearTimeout(timer)
  }, [copyState])

  async function copyRoomLink() {
    const url = window.location.href
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(url)
          setCopyState("copied")
          return
        } catch {
          // Some browsers expose the API but deny clipboard access.
        }
      }
      const previousFocus = document.activeElement
      const input = document.createElement("textarea")
      input.value = url
      input.style.position = "fixed"
      input.style.opacity = "0"
      document.body.append(input)
      input.select()
      let copied = false
      try {
        copied = document.execCommand("copy")
      } finally {
        input.remove()
        if (previousFocus instanceof HTMLElement) previousFocus.focus()
      }
      if (!copied) throw new Error("Copy failed")
      setCopyState("copied")
    } catch {
      setCopyState("failed")
    }
  }

  function baiduStatusMessage(): string {
    switch (baidu.state) {
      case "preparing":
        return t("baiduSourcePreparing")
      case "waiting-owner":
        return t("baiduSourceWaitingOwnerDevice")
      case "mobile":
        return t("baiduDesktopRequired")
      case "adaptor-missing":
        return t("baiduAdapterMissing")
      case "adaptor-incompatible":
        return t("baiduAdapterIncompatible")
      case "owner-offline":
        return t("baiduOwnerOffline")
      case "connection-revoked":
        return t("baiduReconnectRequired")
      default:
        return t("baiduSourcePrepareFailed")
    }
  }

  return (
    <main className={`room-page${cinemaMode ? " room-cinema" : ""}`}>
      <header className="room-topbar" inert={playerFullscreen}>
        <div className="room-heading">
          <h1>{state.room?.name ?? t("enteringBushitsu")}</h1>
          <p className={`room-connection${state.connection === "open" ? " is-connected" : ""}`}>
            {t("roomInfoStatus")}: {roomConnectionLabel(state.connection)}
          </p>
        </div>
        {entered && (
          <div className="room-presence">
            <span className="sr-only">{t("shusseki")}</span>
            <span className="room-presence-count">{state.members.length}</span>
            <ul className="room-presence-faces" aria-hidden="true">
              {state.members.slice(0, 5).map((member) => (
                <li key={member.id} data-role={member.yakuwari}>
                  {initials.segment(member.nickname).containing(0)?.segment}
                </li>
              ))}
            </ul>
          </div>
        )}
        {!entered && (
          <div className="room-actions">
            <a href="/">{t("backHome")}</a>
          </div>
        )}
      </header>
      {entered && (
        <RoomControls
          room={room}
          state={state}
          copied={copyState === "copied"}
          cinemaMode={cinemaMode}
          hidden={playerFullscreen}
          onCopyRoomLink={() => void copyRoomLink()}
        />
      )}
      {copyState === "copied" && <Status className="room-copy-feedback">房间链接已复制</Status>}
      {copyState === "failed" && (
        <Alert className="room-copy-feedback">
          <label>
            无法自动复制，请手动复制房间链接
            <input
              aria-label="房间链接"
              readOnly
              value={window.location.href}
              onFocus={(event) => event.currentTarget.select()}
            />
          </label>
          <button type="button" onClick={() => setCopyState("idle")}>
            关闭
          </button>
        </Alert>
      )}
      {state.error && <Alert>{state.error}</Alert>}
      {state.notice && <Alert>{state.notice}</Alert>}
      {!entered ? (
        <Card className="room-gate">
          <Status>
            {state.admission === "waiting"
              ? t("waitingApproval")
              : state.admission === "closed"
                ? t("nyuushitsuClosed")
                : state.admission === "rejected"
                  ? t("nyuushitsuRejected")
                  : t("enteringBushitsu")}
          </Status>
          <p>
            {t("roomInfoStatus")}: {roomConnectionLabel(state.connection)}
          </p>
          <Button variant="secondary" onClick={() => room.reconnect()}>
            {t("retry")}
          </Button>
        </Card>
      ) : (
        <div className="room-grid">
          <div className="room-main">
            <Card className={current ? "room-current" : "room-current room-current-empty"}>
              {!current && (
                <svg
                  className="room-projection-mark"
                  viewBox="0 0 80 64"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M8 10h64v40H8Zm-4-4h72M40 50v8m-12 0h24"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="m34 23 16 8-16 8Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              {current && <WatchingStatus key={`status-${current.id}`} state={state} />}
              <h2>{current?.title ?? t("roomProgrammeWaiting")}</h2>
              {!current && <p className="room-waiting-hint">{t("roomWaitingHint")}</p>}
              {current && (!isBaidu || baidu.state === "ready") && (
                <PlayerStage
                  key={current.id}
                  room={room}
                  item={current}
                  url={isBaidu ? (baidu.grantUrl ?? undefined) : undefined}
                  onTime={setMediaTime}
                  onOverlayContainerChange={setOverlayContainer}
                  onComposerContainerChange={setComposerContainer}
                  onDanmakuControlsContainerChange={setDanmakuControlsContainer}
                  onDanmakuSettingsContainerChange={setDanmakuSettingsContainer}
                  onControlsVisibilityChange={setControlsShown}
                  cinemaMode={cinemaMode}
                  onCinemaChange={setCinemaMode}
                  onFullscreenChange={setPlayerFullscreen}
                />
              )}
              {current && isBaidu && baidu.state !== "ready" && (
                <output className="room-media-state">
                  <strong>{t("baiduProvider")}</strong>
                  <p>{baiduStatusMessage()}</p>
                  {baidu.state !== "preparing" &&
                    baidu.state !== "waiting-owner" &&
                    baidu.state !== "mobile" && (
                      <Button type="button" variant="secondary" onClick={baidu.retry}>
                        {t("retry")}
                      </Button>
                    )}
                </output>
              )}
              {state.currentId && canQueue && (
                <Button
                  variant="secondary"
                  inert={playerFullscreen}
                  disabled={state.command !== null}
                  onClick={() => room.select(null)}
                >
                  {t("cancelCurrentProgramme")}
                </Button>
              )}
              {!current && state.connection === "open" && (
                <div className="room-start-actions">
                  {state.queue.length ? (
                    <Button
                      variant="secondary"
                      onClick={() => document.getElementById("room-programmes")?.focus()}
                    >
                      查看番组表
                    </Button>
                  ) : (
                    canQueue && (
                      <Button
                        disabled={state.command !== null}
                        onClick={() => document.getElementById("room-source-kind")?.focus()}
                      >
                        添加影片
                      </Button>
                    )
                  )}
                  <Button variant="secondary" onClick={() => void copyRoomLink()}>
                    邀请朋友
                  </Button>
                </div>
              )}
            </Card>
          </div>
          <div className="room-below-stage">
            <div className="room-side" inert={playerFullscreen}>
              <div className="room-chat-rail room-dock">
                <div
                  className="room-rail-tabs"
                  role="tablist"
                  aria-label="部室侧栏"
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
                    event.preventDefault()
                    const ids = ["chat", "danmaku", "members"] as const
                    const index = ids.indexOf(railTab)
                    const next =
                      ids[
                        (index + (event.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length
                      ] ?? "chat"
                    setRailTab(next)
                    document.getElementById(`rail-tab-${next}`)?.focus()
                  }}
                >
                  {(
                    [
                      { id: "chat", label: "交流" },
                      { id: "danmaku", label: "弹幕" },
                      { id: "members", label: "出席" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`rail-tab-${tab.id}`}
                      aria-selected={railTab === tab.id}
                      aria-controls={`rail-panel-${tab.id}`}
                      tabIndex={railTab === tab.id ? 0 : -1}
                      onClick={() => setRailTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div
                  id="rail-panel-chat"
                  role="tabpanel"
                  aria-labelledby="rail-tab-chat"
                  className="room-rail-panel"
                  hidden={railTab !== "chat"}
                >
                  <ChatPanel
                    active={railTab === "chat"}
                    room={room}
                    state={state}
                    composerContainer={playerFullscreen ? composerContainer : null}
                  />
                </div>
                <div
                  id="rail-panel-danmaku"
                  role="tabpanel"
                  aria-labelledby="rail-tab-danmaku"
                  className="room-rail-panel"
                  hidden={railTab !== "danmaku"}
                >
                  <DanmakuFeature
                    roomId={room.roomId}
                    identityId={room.identityId}
                    current={current}
                    roomDefaults={state.danmakuDefaults}
                    defaultsAuthoritative={state.danmakuDefaultsAuthoritative}
                    isHost={room.isHost}
                    canManageRoomDefault={room.isHost && room.can("playlist")}
                    chat={state.chat}
                    names={state.names}
                    mediaTime={mediaTime}
                    overlayContainer={overlayContainer}
                    controlsContainer={danmakuControlsContainer}
                    settingsContainer={playerFullscreen ? danmakuSettingsContainer : null}
                    controlsShown={controlsShown}
                    fingerprint={fingerprint}
                  />
                </div>
                <div
                  id="rail-panel-members"
                  role="tabpanel"
                  aria-labelledby="rail-tab-members"
                  className="room-rail-panel"
                  hidden={railTab !== "members"}
                >
                  <Card className="room-dock-attendance">
                    <h2>
                      {t("shusseki")} · {state.members.length}
                    </h2>
                    <ul className="room-list room-attendance-list">
                      {state.members.map((member) => (
                        <li key={member.id} data-role={member.yakuwari}>
                          <span className="room-member-name">{member.nickname}</span>
                          <span className="room-member-role">
                            {member.yakuwari === "buchou" ? t("buchouRole") : t("memberYakuwari")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </div>
              </div>
            </div>
            <div className="room-queue" inert={playerFullscreen}>
              <QueuePanel room={room} state={state} />
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
