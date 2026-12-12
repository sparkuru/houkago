import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { t } from "houkago-kyoushitsu-core/i18n"
import { useCallback, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import type { ChatLine, RoomRuntime, RoomState } from "./room-runtime"

export function ChatPanel({
  room,
  state,
  active,
  composerContainer,
}: {
  room: RoomRuntime
  state: RoomState
  active: boolean
  composerContainer?: HTMLElement | null
}) {
  const [message, setMessage] = useState("")
  const [sendError, setSendError] = useState("")
  const feed = useRef<HTMLOListElement>(null)
  const following = useRef(true)
  const lastLine = useRef<ChatLine | undefined>(undefined)
  const anchor = useRef<{ line: ChatLine; offset: number } | null>(null)
  const [unread, setUnread] = useState(false)

  const showLatest = useCallback(() => {
    following.current = true
    anchor.current = null
    setUnread(false)
    const list = feed.current
    if (list?.clientHeight) list.scrollTop = list.scrollHeight
  }, [])

  function rememberPosition() {
    const list = feed.current
    if (!list?.clientHeight) return
    if (list.scrollHeight - list.scrollTop - list.clientHeight <= 4) {
      showLatest()
      return
    }
    following.current = false
    // Runtime retains line objects when the 200-message window rolls forward.
    const top = list.getBoundingClientRect().top
    const index = Array.from(list.children).findIndex(
      (child) => child.getBoundingClientRect().bottom > top,
    )
    const line = state.chat[index]
    const row = list.children[index]
    if (line && row) anchor.current = { line, offset: row.getBoundingClientRect().top - top }
  }

  useLayoutEffect(() => {
    const list = feed.current
    if (!list) return
    const latest = state.chat.at(-1)
    const changed = latest && latest !== lastLine.current
    lastLine.current = latest
    if (changed && (!active || !following.current)) {
      following.current = false
      setUnread(true)
    }
    if (!active) return
    if (following.current) showLatest()
    else if (anchor.current) {
      const { line, offset } = anchor.current
      const row = list.children[state.chat.indexOf(line)]
      if (row)
        list.scrollTop +=
          row.getBoundingClientRect().top - list.getBoundingClientRect().top - offset
      else list.scrollTop = 0
    }
  }, [active, state.chat, showLatest])

  useLayoutEffect(() => {
    const list = feed.current
    if (!list) return
    const observer = new ResizeObserver(() => {
      if (following.current && list.clientHeight) showLatest()
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [showLatest])

  const composing = useRef(false)
  const resetComposition = useCallback(() => {
    composing.current = false
  }, [])

  function send(content: string, kind: "chat" | "danmaku"): void {
    if (!content || !room.can("chat") || state.command !== null) return
    if (kind === "danmaku" && content.length > 500) {
      setSendError("弹幕最多500字。")
      return
    }
    const sent = kind === "danmaku" ? room.danmaku(content) : room.chat(content)
    if (sent) {
      showLatest()
      setMessage("")
      setSendError("")
    } else {
      setSendError("房间连接不可用，请重试。")
    }
  }

  const composer = (
    <form
      className="room-chat-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (!composing.current) send(message.trim(), "chat")
      }}
    >
      <Label htmlFor="chat-message">{t("oshaberiLabel")}</Label>
      <Input
        ref={resetComposition}
        id="chat-message"
        value={message}
        disabled={!room.can("chat") || state.command !== null}
        onChange={(event) => setMessage(event.target.value)}
        onCompositionStart={() => {
          composing.current = true
        }}
        onCompositionEnd={() => {
          composing.current = false
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.nativeEvent.isComposing || composing.current)) {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
        placeholder={t("messagePlaceholder")}
      />
      <div className="room-chat-actions">
        <Button
          type="button"
          variant="secondary"
          disabled={!room.can("chat") || state.command !== null || !message.trim()}
          onClick={() => send(message.trim(), "danmaku")}
        >
          弹幕
        </Button>
        <Button
          type="submit"
          disabled={!room.can("chat") || state.command !== null || !message.trim()}
        >
          {t("send")}
        </Button>
      </div>
      {sendError && (
        <p className="room-chat-send-error" role="alert">
          {sendError}
        </p>
      )}
    </form>
  )

  return (
    <Card className="room-chat-panel">
      <h2>聊天室</h2>
      <ol
        tabIndex={-1}
        ref={feed}
        onScroll={rememberPosition}
        className="room-feed"
        aria-label="聊天室消息"
      >
        {state.chat.map((line, index) => (
          <li key={`${line.ts}:${line.senderId}:${index}`}>
            {line.kind === "danmaku" && (
              <>
                <small>[{t("chatDanmakuBadge")}]</small>{" "}
              </>
            )}
            <strong>{state.names[line.senderId] ?? line.senderId}</strong>：{line.content}
          </li>
        ))}
      </ol>
      {unread && (
        <Button
          className="room-new-messages"
          onClick={() => {
            showLatest()
            feed.current?.focus({ preventScroll: true })
          }}
        >
          新消息 ↓
        </Button>
      )}
      {composerContainer ? createPortal(composer, composerContainer) : composer}
    </Card>
  )
}
