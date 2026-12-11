import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Kengen, NyuushitsuMode } from "houkago-kousoku"
import { t } from "houkago-kyoushitsu-core/i18n"
import {
  KENGEN_PRESETS,
  type KengenPresetId,
  kengenEquals,
  kengenPresetId,
} from "houkago-kyoushitsu-core/kengen-policy"
import { useEffect, useRef, useState } from "react"
import type { RoomRuntime, RoomState } from "./room-runtime"

export function GovernancePanel({ room, state }: { room: RoomRuntime; state: RoomState }) {
  const firstPermissionRef = useRef<HTMLInputElement>(null)
  const [modeDraft, setModeDraft] = useState<NyuushitsuMode>(state.mode)
  const [password, setPassword] = useState("")
  const [admissionFeedback, setAdmissionFeedback] = useState<
    | { kind: "pending"; mode: NyuushitsuMode; revision: number }
    | { kind: "saved"; mode: NyuushitsuMode }
    | { kind: "failed" }
    | null
  >(null)
  const [permissionFeedback, setPermissionFeedback] = useState<
    { kind: "pending"; value: Kengen; revision: number } | { kind: "saved" | "failed" } | null
  >(null)
  useEffect(() => setModeDraft(state.mode), [state.mode])
  useEffect(() => {
    if (admissionFeedback?.kind !== "pending" || state.command === "admission") return
    if (
      state.connection === "open" &&
      !state.error &&
      state.mode === admissionFeedback.mode &&
      state.commandConfirmation?.kind === "admission" &&
      state.commandConfirmation.revision > admissionFeedback.revision
    ) {
      setPassword("")
      setAdmissionFeedback({ kind: "saved", mode: admissionFeedback.mode })
    } else {
      setAdmissionFeedback({ kind: "failed" })
    }
  }, [
    admissionFeedback,
    state.command,
    state.commandConfirmation,
    state.connection,
    state.error,
    state.mode,
  ])
  useEffect(() => {
    if (admissionFeedback?.kind !== "saved") return
    const timer = window.setTimeout(() => setAdmissionFeedback(null), 4000)
    return () => window.clearTimeout(timer)
  }, [admissionFeedback])
  useEffect(() => {
    if (permissionFeedback?.kind !== "pending" || state.command === "permissions") return
    if (
      state.connection === "open" &&
      !state.error &&
      kengenEquals(state.permissions, permissionFeedback.value) &&
      state.commandConfirmation?.kind === "permissions" &&
      state.commandConfirmation.revision > permissionFeedback.revision
    ) {
      setPermissionFeedback({ kind: "saved" })
    } else {
      setPermissionFeedback({ kind: "failed" })
    }
  }, [
    permissionFeedback,
    state.command,
    state.commandConfirmation,
    state.connection,
    state.error,
    state.permissions,
  ])
  useEffect(() => {
    if (permissionFeedback?.kind !== "saved") return
    const timer = window.setTimeout(() => setPermissionFeedback(null), 4000)
    return () => window.clearTimeout(timer)
  }, [permissionFeedback])
  const busy = state.command !== null
  const admissionDirty = modeDraft !== state.mode || (modeDraft === "password" && !!password)
  const selectedPreset = kengenPresetId(state.permissions)
  const modeHint = {
    open: "登录用户可直接加入房间。",
    approval: "新成员需要房主审批；已有成员可直接进入。",
    closed: "新成员无法加入；已有成员仍可进入。",
    password: "当前版本暂不支持新成员通过密码加入；已有成员仍可进入。",
  }[modeDraft]
  const permissionNames = {
    chat: t("chatPermission"),
    playlist: t("playlistPermission"),
    playback: t("playbackControl"),
  }
  const permissionDescriptions = {
    chat: "聊天与弹幕",
    playlist: "选片、添加、删除；排序和清空仅房主可操作",
    playback: "播放、暂停、进度和速度",
  }
  function updatePermissions(value: Kengen) {
    const revision = room.getSnapshot().commandConfirmation?.revision ?? 0
    room.setPermissions(value)
    setPermissionFeedback(
      room.getSnapshot().command === "permissions"
        ? { kind: "pending", value, revision }
        : { kind: "failed" },
    )
  }
  if (!room.isHost) return null
  return (
    <section
      className="room-controls-governance"
      aria-labelledby="room-controls-governance-heading"
    >
      <div className="room-controls-section-heading">
        <div>
          <h3 id="room-controls-governance-heading">访问与权限</h3>
          <p className="room-controls-page-description">决定谁可以进入，以及来宾可以做什么。</p>
        </div>
      </div>
      <div className="room-controls-setting">
        <div className="room-controls-setting-description">
          <h4>{t("nyuushitsuModeHeading")}</h4>
          <p id="room-controls-admission-hint" className="room-controls-help">
            {modeHint}
          </p>
        </div>
        <fieldset className="room-controls-governance-section room-controls-admission room-form">
          <legend className="sr-only">{t("nyuushitsuModeHeading")}</legend>
          <Label className="sr-only" htmlFor="admission-mode">
            {t("nyuushitsuModeHeading")}
          </Label>
          <select
            id="admission-mode"
            value={modeDraft}
            disabled={busy}
            aria-describedby="room-controls-admission-hint"
            onChange={(event) => {
              setModeDraft(event.target.value as NyuushitsuMode)
              setAdmissionFeedback(null)
            }}
          >
            <option value="open">{t("nyuushitsuModeOpen")}</option>
            <option value="approval">{t("nyuushitsuModeApproval")}</option>
            <option value="closed">{t("nyuushitsuModeClosed")}</option>
            <option value="password">{t("nyuushitsuModePassword")}</option>
          </select>
          {modeDraft === "password" && (
            <>
              <Label htmlFor="admission-password">{t("nyuushitsuPasswordLabel")}</Label>
              <Input
                id="admission-password"
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setAdmissionFeedback(null)
                }}
                autoComplete="new-password"
              />
            </>
          )}
          {(admissionDirty || admissionFeedback?.kind === "pending") && (
            <Button
              className="room-controls-save-button"
              disabled={
                busy ||
                state.connection !== "open" ||
                (modeDraft === "password" && !password.trim())
              }
              onClick={() => {
                const revision = room.getSnapshot().commandConfirmation?.revision ?? 0
                room.setAdmission(modeDraft, modeDraft === "password" ? password : undefined)
                if (room.getSnapshot().command === "admission") {
                  setAdmissionFeedback({ kind: "pending", mode: modeDraft, revision })
                } else {
                  setAdmissionFeedback({ kind: "failed" })
                }
              }}
            >
              {admissionFeedback?.kind === "pending" ? "保存中…" : "保存入室方式"}
            </Button>
          )}
          <output
            className="room-controls-admission-feedback"
            data-state={admissionFeedback?.kind ?? (admissionDirty ? "draft" : "idle")}
            aria-live="polite"
          >
            {admissionFeedback?.kind === "pending"
              ? "等待房间确认…"
              : admissionFeedback?.kind === "saved"
                ? admissionFeedback.mode === "password"
                  ? "密码模式已确认，密码本身不会回显"
                  : "入室方式已保存"
                : admissionFeedback?.kind === "failed"
                  ? "未能确认保存，请重试"
                  : admissionDirty
                    ? "尚未保存"
                    : ""}
          </output>
        </fieldset>
      </div>
      <section
        className="room-controls-governance-section room-controls-permission-management"
        aria-labelledby="room-controls-permission-form-heading"
      >
        <div className="room-controls-subsection-heading room-controls-permission-heading">
          <h4 id="room-controls-permission-form-heading">{t("guestKengenGroupAria")}</h4>
          <span className="room-controls-permission-hint">更改立即生效</span>
        </div>
        <fieldset className="room-controls-preset-fieldset">
          <legend className="sr-only">{t("kengenPresetGroupAria")}</legend>
          <div className="room-controls-preset-segmented">
            {KENGEN_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                className="room-controls-preset-option"
                type="button"
                variant="secondary"
                aria-label={presetLabel(preset.id)}
                aria-describedby={`room-preset-description-${preset.id}`}
                aria-pressed={selectedPreset === preset.id}
                disabled={busy || state.connection !== "open"}
                onClick={() => {
                  if (selectedPreset !== preset.id) updatePermissions({ ...preset.kengen })
                }}
              >
                <span>{presetLabel(preset.id)}</span>
                <small id={`room-preset-description-${preset.id}`}>
                  {preset.id === "chat"
                    ? "发言"
                    : preset.id === "playback"
                      ? "发言 · 播放"
                      : "发言 · 播放 · 选片"}
                </small>
              </Button>
            ))}
            <Button
              className="room-controls-preset-option"
              type="button"
              variant="secondary"
              aria-label="自定义"
              aria-describedby="room-preset-description-custom"
              aria-pressed={selectedPreset === null}
              disabled={busy || state.connection !== "open"}
              onClick={() => firstPermissionRef.current?.focus()}
            >
              <span>自定义</span>
              <small id="room-preset-description-custom">调整权限明细</small>
            </Button>
          </div>
        </fieldset>
        <output className="room-controls-live-note" data-state={permissionFeedback?.kind ?? "idle"}>
          {permissionFeedback?.kind === "pending"
            ? "正在应用权限…"
            : permissionFeedback?.kind === "saved"
              ? "权限已更新"
              : permissionFeedback?.kind === "failed"
                ? "未能确认权限更新，请重试"
                : ""}
        </output>
        <fieldset className="room-controls-permission-fieldset">
          <legend>{t("kengenPermissionDetails")}</legend>
          <div className="room-controls-permission-checks">
            {(["chat", "playlist", "playback"] as const).map((key) => (
              <label
                key={key}
                className="room-controls-permission-row"
                data-state={state.permissions[key] ? "allowed" : "blocked"}
              >
                <span className="room-controls-permission-copy">
                  <span className="room-controls-permission-name">{permissionNames[key]}</span>
                  <span
                    id={`room-permission-description-${key}`}
                    className="room-controls-permission-description"
                  >
                    {permissionDescriptions[key]}
                  </span>
                  <span className="room-controls-permission-state" aria-hidden="true">
                    {state.permissions[key] ? t("allowed") : t("blocked")}
                  </span>
                </span>
                <input
                  ref={key === "chat" ? firstPermissionRef : undefined}
                  type="checkbox"
                  aria-label={permissionNames[key]}
                  aria-describedby={`room-permission-description-${key}`}
                  checked={state.permissions[key]}
                  disabled={busy || state.connection !== "open"}
                  onChange={(event) =>
                    updatePermissions({
                      ...state.permissions,
                      [key]: event.target.checked,
                    })
                  }
                />
              </label>
            ))}
          </div>
        </fieldset>
      </section>
    </section>
  )
}

export function MemberGovernance({
  room,
  state,
  part,
}: { room: RoomRuntime; state: RoomState; part: "requests" | "roster" }) {
  const [removedMember, setRemovedMember] = useState<string | null>(null)
  const [decision, setDecision] = useState<
    | { kind: "pending"; senderId: string; approved: boolean; revision: number }
    | { kind: "done" | "failed"; approved: boolean }
    | null
  >(null)
  useEffect(() => {
    if (!removedMember) return
    const timer = window.setTimeout(() => setRemovedMember(null), 4000)
    return () => window.clearTimeout(timer)
  }, [removedMember])
  useEffect(() => {
    if (decision?.kind !== "pending" || state.command === "decision") return
    if (
      state.connection === "open" &&
      !state.error &&
      !state.pending.some((request) => request.senderId === decision.senderId) &&
      state.commandConfirmation?.kind === "decision" &&
      state.commandConfirmation.revision > decision.revision
    ) {
      setDecision({ kind: "done", approved: decision.approved })
    } else {
      setDecision({ kind: "failed", approved: decision.approved })
    }
  }, [
    decision,
    state.command,
    state.commandConfirmation,
    state.connection,
    state.error,
    state.pending,
  ])
  useEffect(() => {
    if (decision?.kind !== "done") return
    const timer = window.setTimeout(() => setDecision(null), 4000)
    return () => window.clearTimeout(timer)
  }, [decision])
  const busy = state.command !== null
  function decide(senderId: string, approved: boolean) {
    const revision = room.getSnapshot().commandConfirmation?.revision ?? 0
    room.decide(senderId, approved)
    setDecision(
      room.getSnapshot().command === "decision"
        ? { kind: "pending", senderId, approved, revision }
        : { kind: "failed", approved },
    )
  }
  if (!room.isHost || (part === "requests" && state.pending.length === 0 && !decision)) return null
  return (
    <div className="room-controls-member-governance" data-part={part}>
      {part === "requests" && (
        <section
          className="room-controls-governance-section room-controls-member-block"
          aria-labelledby="room-controls-pending-heading"
        >
          <div className="room-controls-subsection-heading">
            <h4 id="room-controls-pending-heading">{t("roomInfoPending")}</h4>
            <span>{state.pending.length}</span>
          </div>
          <output className="room-controls-member-feedback" data-state={decision?.kind ?? "idle"}>
            {decision?.kind === "pending"
              ? "正在处理申请…"
              : decision?.kind === "done"
                ? decision.approved
                  ? "已同意入室"
                  : "已拒绝入室"
                : decision?.kind === "failed"
                  ? "未能处理申请，请重试"
                  : ""}
          </output>
          <div className="room-controls-governance-list">
            {state.pending.map((request) => (
              <div key={request.senderId} className="room-controls-governance-row">
                <span className="room-controls-governance-name">{request.nickname}</span>
                <div className="room-actions">
                  <Button
                    disabled={busy || state.connection !== "open"}
                    onClick={() => decide(request.senderId, true)}
                  >
                    {t("approve")}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={busy || state.connection !== "open"}
                    onClick={() => decide(request.senderId, false)}
                  >
                    {t("reject")}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {part === "roster" && (
        <section
          className="room-controls-governance-section room-controls-member-block"
          aria-labelledby="room-controls-roster-heading"
        >
          <div className="room-controls-subsection-heading">
            <h4 id="room-controls-roster-heading">{t("durableMembersHeading")}</h4>
            <span>{state.meibo.length}</span>
          </div>
          <p className="room-controls-help">已加入房间的账号，房主可以移除其他成员。</p>
          <output className="room-controls-member-feedback">
            {state.command === "remove"
              ? "正在移除成员…"
              : removedMember
                ? `已移除 ${removedMember}`
                : ""}
          </output>
          {state.meibo.length === 0 ? (
            <p className="room-controls-empty">{t("noDurableMembers")}</p>
          ) : (
            <div className="room-controls-governance-list">
              {state.meibo.map((member) => (
                <div key={member.id} className="room-controls-governance-row">
                  <span className="room-controls-governance-name">{member.username}</span>
                  {member.id !== room.identityId && (
                    <Button
                      variant="ghost"
                      disabled={busy || state.connection !== "open"}
                      onClick={async () => {
                        if (!window.confirm(t("removeMemberTitle"))) return
                        setRemovedMember(null)
                        const result = await room.removeMember(member.id)
                        if (result?.ok) setRemovedMember(member.username)
                      }}
                    >
                      {t("removeMember")}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export function PermissionSummary({ permissions }: { permissions: Kengen }) {
  return (
    <p className="room-controls-permission-summary">
      {t("kengenPolicyCurrent")}：<strong>{presetLabel(kengenPresetId(permissions))}</strong>
    </p>
  )
}

function presetLabel(id: KengenPresetId | null): string {
  switch (id) {
    case "chat":
      return t("kengenPresetChat")
    case "playback":
      return t("kengenPresetPlayback")
    case "playlist":
      return t("kengenPresetPlaylist")
    default:
      return t("kengenPresetCustom")
  }
}
