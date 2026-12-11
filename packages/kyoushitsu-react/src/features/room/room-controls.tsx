import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useNavigate } from "@tanstack/react-router"
import { t } from "houkago-kyoushitsu-core/i18n"
import {
  formatLastSeen,
  formatOnlineDuration,
  historicalMembers,
  onlineMembers,
} from "houkago-kyoushitsu-core/member-presence"
import { useEffect, useRef, useState } from "react"
import { GovernancePanel, MemberGovernance, PermissionSummary } from "./governance-panel"
import { roomConnectionLabel } from "./room-connection-label"
import type { RoomRuntime, RoomState } from "./room-runtime"
import { RoomSpeedDial } from "./room-speed-dial"
import type { RoomSpeedDialAction } from "./room-speed-dial"

export function RoomControls({
  room,
  state,
  copied,
  onCopyRoomLink,
  cinemaMode = false,
  hidden = false,
}: {
  room: RoomRuntime
  state: RoomState
  copied: boolean
  onCopyRoomLink: () => void
  cinemaMode?: boolean
  hidden?: boolean
}) {
  const navigate = useNavigate()
  const [controlsOpen, setControlsOpen] = useState(false)
  const [section, setSection] = useState<"overview" | "access" | "members">("overview")
  const launcherRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hidden) return
    setControlsOpen(false)
    if (dialogRef.current?.open) dialogRef.current.close()
  }, [hidden])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (controlsOpen && !dialog.open) {
      dialog.showModal()
      closeButtonRef.current?.focus()
    } else if (!controlsOpen && dialog.open) {
      dialog.close()
    }
  }, [controlsOpen])

  useEffect(() => {
    if (!controlsOpen || hidden) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [controlsOpen, hidden])

  const actions: RoomSpeedDialAction[] = [
    {
      id: "room-information",
      label: room.isHost ? t("roomControlHeading") : t("roomInfoHeading"),
      icon: <SettingsIcon />,
      onActivate: () => {
        setSection("overview")
        setControlsOpen(true)
      },
      opensDialog: true,
    },
    {
      id: "copy-room-link",
      label: copied ? "已复制" : t("copyRoomLinkAria"),
      icon: <LinkIcon />,
      onActivate: onCopyRoomLink,
    },
    {
      id: "back-home",
      label: t("backHome"),
      icon: <BackIcon />,
      onActivate: () => void navigate({ to: "/", search: { revoked: undefined } }),
    },
  ]

  return (
    <>
      <RoomSpeedDial
        actions={actions}
        launcherRef={launcherRef}
        launcherLabel={room.isHost ? t("roomControlHeading") : t("roomInfoHeading")}
        closeLabel={t("providerDialogClose")}
        cinemaMode={cinemaMode}
        hidden={hidden}
      />
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Native dialog Escape handling remains available; this click only dismisses when the native backdrop is the event target. */}
      <dialog
        ref={dialogRef}
        className={`room-controls-dialog${room.isHost ? "" : " room-controls-dialog--guest"}`}
        aria-labelledby="room-controls-dialog-title"
        onCancel={() => setControlsOpen(false)}
        onClose={() => {
          setControlsOpen(false)
          window.requestAnimationFrame(() => launcherRef.current?.focus())
        }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
          if (
            event.clientX < left ||
            event.clientX > right ||
            event.clientY < top ||
            event.clientY > bottom
          ) {
            event.currentTarget.close()
          }
        }}
      >
        <header className="room-controls-dialog-header">
          <div className="room-controls-dialog-heading">
            <h2 id="room-controls-dialog-title">
              {room.isHost ? t("roomControlHeading") : t("roomInfoHeading")}
            </h2>
          </div>
          <div className="room-controls-dialog-actions">
            <output className="room-controls-dialog-status" data-status={state.connection}>
              <span aria-hidden="true" />
              {roomConnectionLabel(state.connection)}
            </output>
            <Button
              ref={closeButtonRef}
              className="room-controls-dialog-close"
              variant="ghost"
              aria-label={t("providerDialogClose")}
              onClick={() => dialogRef.current?.close()}
            >
              <span aria-hidden="true">×</span>
            </Button>
          </div>
        </header>
        <div className="room-controls-workspace">
          <nav className="room-controls-nav" aria-label="房间控制导航">
            {(
              [
                { id: "overview", label: "概览" },
                ...(room.isHost ? [{ id: "access" as const, label: "访问与权限" }] : []),
                { id: "members", label: "成员" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={section === item.id ? "page" : undefined}
                aria-controls={`room-controls-panel-${item.id}`}
                onClick={() => {
                  setSection(item.id)
                  contentRef.current?.scrollTo({ top: 0 })
                }}
              >
                <span>{item.label}</span>
                {item.id === "members" && state.pending.length > 0 && room.isHost && (
                  <span
                    className="room-controls-nav-count"
                    aria-label={`${state.pending.length} 个待审请求`}
                  >
                    {state.pending.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div ref={contentRef} className="room-controls-dialog-body">
            {state.error && (
              <div className="room-controls-dialog-error">
                <Alert>{state.error}</Alert>
              </div>
            )}
            <div
              id="room-controls-panel-overview"
              className="room-controls-panel"
              hidden={section !== "overview"}
            >
              <RoomOverview
                room={room}
                state={state}
                onShowMembers={() => {
                  setSection("members")
                  contentRef.current?.scrollTo({ top: 0 })
                }}
              />
            </div>
            {room.isHost && (
              <div
                id="room-controls-panel-access"
                className="room-controls-panel"
                hidden={section !== "access"}
              >
                <GovernancePanel room={room} state={state} />
              </div>
            )}
            <div
              id="room-controls-panel-members"
              className="room-controls-panel"
              hidden={section !== "members"}
            >
              <RoomInformation
                room={room}
                state={state}
                active={controlsOpen && !hidden && section === "members"}
              />
              {room.isHost && <MemberGovernance room={room} state={state} part="roster" />}
            </div>
          </div>
        </div>
      </dialog>
    </>
  )
}

function RoomOverview({
  room,
  state,
  onShowMembers,
}: { room: RoomRuntime; state: RoomState; onShowMembers: () => void }) {
  const modeLabel = {
    open: t("nyuushitsuModeOpen"),
    approval: t("nyuushitsuModeApproval"),
    closed: t("nyuushitsuModeClosed"),
    password: t("nyuushitsuModePassword"),
  }[state.mode]

  return (
    <section className="room-controls-overview" aria-labelledby="room-controls-info-heading">
      <div className="room-controls-section-heading">
        <div>
          <h3 id="room-controls-info-heading">房间概览</h3>
          <p className="room-controls-page-description">查看房间状态和当前的来宾权限。</p>
        </div>
      </div>
      <dl className="room-controls-info-list">
        <div>
          <dt>{t("roomInfoStatus")}</dt>
          <dd>{roomConnectionLabel(state.connection)}</dd>
        </div>
        <div>
          <dt>{t("roomInfoAdmissionMode")}</dt>
          <dd>{modeLabel}</dd>
        </div>
        <div>
          <dt>{t("roomAdmissionHeading")}</dt>
          <dd>{t("nyuushitsuStatusEntered")}</dd>
        </div>
        {room.isHost && (
          <div>
            <dt>{t("roomInfoPending")}</dt>
            <dd>
              {state.pending.length > 0 ? (
                <button
                  className="room-controls-pending-link"
                  type="button"
                  onClick={onShowMembers}
                >
                  {state.pending.length} 个申请 <span aria-hidden="true">→</span>
                </button>
              ) : (
                "暂无申请"
              )}
            </dd>
          </div>
        )}
      </dl>
      <section className="room-controls-permission-panel" aria-label={t("guestKengenGroupAria")}>
        <PermissionSummary permissions={state.permissions} />
        <ul className="room-controls-permissions">
          {(["chat", "playlist", "playback"] as const).map((key) => (
            <li key={key} data-state={state.permissions[key] ? "allowed" : "blocked"}>
              <span>
                {key === "chat"
                  ? t("chatPermission")
                  : key === "playlist"
                    ? t("playlistPermission")
                    : t("playbackControl")}
              </span>
              <strong>{state.permissions[key] ? t("allowed") : t("blocked")}</strong>
            </li>
          ))}
        </ul>
      </section>
    </section>
  )
}

function RoomInformation({
  room,
  state,
  active,
}: { room: RoomRuntime; state: RoomState; active: boolean }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [active])
  const online = onlineMembers(state.presenceById)
  const history = historicalMembers(state.presenceById)
  return (
    <section className="room-controls-info" aria-labelledby="room-controls-members-heading">
      <div className="room-controls-subsection-heading">
        <div>
          <div className="room-controls-member-title">
            <h3 id="room-controls-members-heading">{t("roomMembersHeading")}</h3>
            {room.isHost && (
              <span aria-label={`成员名册人数 ${state.meibo.length}`}>{state.meibo.length}</span>
            )}
          </div>
          <p className="room-controls-page-description">
            查看在线与历史记录{room.isHost ? "，管理入室申请和成员名册" : ""}。
          </p>
        </div>
      </div>
      {room.isHost && <MemberGovernance room={room} state={state} part="requests" />}
      <div className="room-controls-member-sections">
        <section
          className="room-controls-member-section room-controls-member-block"
          aria-labelledby="room-online-members-heading"
        >
          <div className="room-controls-subsection-heading room-controls-subsection-heading--minor">
            <h4 id="room-online-members-heading">{t("onlineMembersHeading")}</h4>
            <span>{online.length}</span>
          </div>
          {online.length === 0 ? (
            <p className="room-controls-empty">{t("noOnlineMembers")}</p>
          ) : (
            <div className="room-controls-member-table-wrap">
              <table className="room-controls-member-table w-full table-fixed text-left">
                <thead>
                  <tr>
                    <th scope="col">{t("memberName")}</th>
                    <th scope="col">{t("memberRole")}</th>
                    <th scope="col">{t("memberOnlineDuration")}</th>
                  </tr>
                </thead>
                <tbody>
                  {online.map((member) => (
                    <tr key={member.id}>
                      <td className="break-words" data-label={t("memberName")}>
                        {member.nickname}
                      </td>
                      <td data-label={t("memberRole")}>
                        {member.yakuwari === "buchou" ? t("buchouRole") : t("memberYakuwari")}
                      </td>
                      <td
                        data-label={t("memberOnlineDuration")}
                        data-testid="member-online-duration"
                      >
                        {formatOnlineDuration(member.joinedAt, now, {
                          hour: t("durationHour"),
                          minute: t("durationMinute"),
                          second: t("durationSecond"),
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section
          className="room-controls-member-section room-controls-member-block"
          aria-labelledby="room-history-members-heading"
        >
          <div className="room-controls-subsection-heading room-controls-subsection-heading--minor">
            <h4 id="room-history-members-heading">{t("historyMembersHeading")}</h4>
            <span>{history.length}</span>
          </div>
          {history.length === 0 ? (
            <p className="room-controls-empty">{t("noHistoryMembers")}。离开的成员会显示在这里。</p>
          ) : (
            <div className="room-controls-member-table-wrap">
              <table className="room-controls-member-table w-full table-fixed text-left">
                <thead>
                  <tr>
                    <th scope="col">{t("memberName")}</th>
                    <th scope="col">{t("memberRole")}</th>
                    <th scope="col">{t("memberLastLogin")}</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((member) => (
                    <tr key={member.id}>
                      <td className="break-words" data-label={t("memberName")}>
                        {member.nickname}
                      </td>
                      <td data-label={t("memberRole")}>
                        {member.yakuwari === "buchou" ? t("buchouRole") : t("memberYakuwari")}
                      </td>
                      <td data-label={t("memberLastLogin")}>
                        <time dateTime={new Date(member.lastSeenAt).toISOString()}>
                          {formatLastSeen(member.lastSeenAt)}
                        </time>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="8" cy="6" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="10" cy="18" r="2" />
    </svg>
  )
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <path d="M10 13.5a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.72 1.72M14 10.5a4 4 0 0 0-5.66 0l-3 3A4 4 0 0 0 11 19.16l1.72-1.72" />
    </svg>
  )
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      <path d="M19 12H5m6-6-6 6 6 6" />
    </svg>
  )
}
