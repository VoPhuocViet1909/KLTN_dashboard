import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ExternalLink, Info, Phone, Send, ShieldAlert, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useApplyProposal } from '@/lib/api/config'
import { toApiError } from '@/lib/api/errors'
import { CHAT_MOCK, sendChat, type ChatProposal, type ChatRequest, type ChatResponse } from '@/lib/api/insights'
import { useAuth } from '@/auth/context'
import {
  chatErrorMessage, chatStorageKey, historyOf, isValidProposal, loadExchanges, MAX_MESSAGE, numberCitations, proposalText,
  saveExchanges, sessionStore, type Exchange,
} from '@/lib/chat'

const SUGGESTIONS = [
  'Cúi đầu nhìn màn hình cả ngày thì cổ có bị ảnh hưởng không?',
  'Làm sao để đỡ mỏi mắt khi học máy tính buổi tối?',
  'Ngồi lâu quá thì nên đứng dậy thế nào cho hợp lý?',
  'Số liệu ngồi tuần này của tôi ra sao?',
]

function ProposalCard({ proposal }: { proposal: ChatProposal }) {
  const apply = useApplyProposal()
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return <p className="text-sm text-muted-foreground">Đã bỏ qua đề xuất. Cài đặt giữ nguyên.</p>

  const accept = () => apply.mutate(proposal, { onSuccess: () => toast.success('Đã lưu cấu hình') })

  return (
    <div className="space-y-3 rounded-lg border bg-accent p-4">
      <p className="text-sm">
        <strong className="font-medium">Đề xuất đổi cài đặt:</strong> {proposalText(proposal)}
      </p>
      {apply.isSuccess ? (
        <p className="text-sm text-muted-foreground" role="status">Đã lưu cấu hình theo đề xuất này.</p>
      ) : (
        <>
          {apply.error && (
            <p className="text-sm text-destructive" role="alert">
              Chưa lưu được cấu hình: {toApiError(apply.error).message}. Bạn có thể thử lại.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11 px-4" disabled={apply.isPending} onClick={accept}>
              {apply.isPending ? 'Đang lưu…' : 'Đồng ý'}
            </Button>
            <Button variant="outline" className="min-h-11 px-4" disabled={apply.isPending} onClick={() => setDismissed(true)}>
              Bỏ qua
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function Answer({ response, id }: { response: ChatResponse; id: string }) {
  if (response.kind === 'red_flag') {
    return (
      <div role="alert" className="space-y-3 rounded-xl border-2 border-destructive bg-background p-4 sm:p-6">
        <p className="flex items-center gap-2 text-base font-semibold">
          <TriangleAlert aria-hidden className="size-5 shrink-0 text-destructive" />
          Cần được bác sĩ kiểm tra ngay
        </p>
        <p className="text-sm whitespace-pre-wrap">{response.answer}</p>
        <Button asChild className="min-h-11 px-4">
          <a href="tel:115"><Phone aria-hidden />Gọi cấp cứu 115</a>
        </Button>
      </div>
    )
  }

  const { segments, sources } = numberCitations(response.answer, response.citations)
  const neutral = response.kind === 'fallback' || response.kind === 'refusal_out_of_scope'

  return (
    <div className={`space-y-3 rounded-xl border p-4 sm:p-6 ${neutral ? 'bg-muted' : 'bg-background'}`}>
      {response.kind === 'fallback' && (
        <p className="flex items-start gap-2 text-sm font-medium">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          Trợ lý tạm thời không trả lời được, đây là các thông tin liên quan nhất
        </p>
      )}
      {response.cardsStatus === 'draft' && <Badge variant="outline">Thẻ chưa duyệt</Badge>}
      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
        {segments.map((segment, i) =>
          typeof segment === 'string' ? segment : (
            <sup key={i} className="tabular">
              {segment.map((n) => (
                <a key={n} href={`#${id}-${n}`} aria-label={`Nguồn ${n}`} className="px-0.5 font-medium text-primary hover:underline">
                  [{n}]
                </a>
              ))}
            </sup>
          ),
        )}
      </p>
      {sources.length > 0 && (
        <div className="space-y-1.5 border-t pt-3">
          <h3 className="text-xs font-medium">Nguồn</h3>
          <ol className="space-y-1.5 text-xs text-muted-foreground">
            {sources.map((source) => (
              <li key={source.cardId} id={`${id}-${source.number}`} className="flex gap-2">
                <span className="tabular shrink-0">[{source.number}]</span>
                <ul className="min-w-0 space-y-1 break-words">
                  {source.items.map((item, i) => (
                    <li key={i}>
                      {item.citation}{' '}
                      {item.href ? (
                        <a href={item.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                          Mở nguồn<ExternalLink aria-hidden className="size-3" />
                        </a>
                      ) : (
                        <Badge variant="secondary">Tài liệu của nhóm</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      )}
      {response.proposal && isValidProposal(response.proposal) && <ProposalCard proposal={response.proposal} />}
    </div>
  )
}

function Question({ text }: { text: string }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] rounded-xl bg-accent px-4 py-2.5 text-sm break-words whitespace-pre-wrap">
      <span className="sr-only">Bạn hỏi: </span>
      {text}
    </p>
  )
}

/**
 * Hội thoại nằm trong state và được chép vào sessionStorage để tải lại trang không mất ngữ cảnh
 * (dữ liệu sức khỏe: không dùng localStorage, tự xóa khi đóng tab hoặc đăng xuất). Đổi `key` là bắt đầu lại.
 */
function Conversation({ storageKey, onReset }: { storageKey: string; onReset: () => void }) {
  const [exchanges, setExchanges] = useState<Exchange[]>(() => loadExchanges(sessionStore(), storageKey))
  const [draft, setDraft] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  // gcTime 0: rời trang là bỏ luôn câu hỏi/câu trả lời khỏi bộ nhớ đệm của TanStack Query.
  const chat = useMutation({ mutationFn: (body: ChatRequest) => sendChat(body), gcTime: 0 })

  useEffect(() => {
    saveExchanges(sessionStore(), storageKey, exchanges)
  }, [storageKey, exchanges])

  useEffect(() => {
    if (exchanges.length || chat.isPending) bottom.current?.scrollIntoView({ block: 'end' })
  }, [exchanges.length, chat.isPending])

  const send = (text: string) => {
    const message = text.trim()
    if (!message || chat.isPending) return
    setDraft('')
    chat.mutate(
      { message, history: historyOf(exchanges) },
      {
        onSuccess: (response) => setExchanges((all) => [...all, { question: message, response }]),
        // Lỗi: trả câu hỏi về ô nhập để gửi lại, trừ khi người dùng đã gõ câu khác.
        onError: () => setDraft((current) => current || message),
      },
    )
    input.current?.focus()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    send(draft)
  }

  const keyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // isComposing: bộ gõ đang ghép chữ thì Enter là chốt chữ, không phải gửi.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send(draft)
    }
  }

  const empty = !exchanges.length && !chat.isPending

  return (
    <>
      {!empty && (
        <div className="flex justify-end">
          <Button variant="outline" className="min-h-11 px-4" onClick={onReset}>Cuộc trò chuyện mới</Button>
        </div>
      )}

      {empty && (
        <section className="space-y-3 rounded-xl border bg-background p-4 sm:p-6">
          <h2 className="text-base font-medium">Bạn có thể hỏi</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map((s) => (
              <li key={s}>
                <Button variant="outline" className="h-full min-h-11 w-full justify-start px-3 py-2 text-left whitespace-normal" onClick={() => send(s)}>
                  {s}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div role="log" aria-label="Hội thoại" className="space-y-4">
        {exchanges.map((e, i) => (
          <div key={i} className="space-y-4">
            <Question text={e.question} />
            <Answer response={e.response} id={`source-${i}`} />
          </div>
        ))}
        {chat.isPending && <Question text={chat.variables.message} />}
      </div>

      {chat.isPending && <p role="status" className="text-sm text-muted-foreground">Trợ lý đang trả lời…</p>}
      {chat.error && (
        <p role="alert" className="rounded-lg border bg-background px-4 py-3 text-sm text-destructive">
          {chatErrorMessage(toApiError(chat.error))}
        </p>
      )}

      <form onSubmit={submit} className="space-y-2">
        <label htmlFor="chat-message" className="block text-sm font-medium">Câu hỏi của bạn</label>
        <textarea
          ref={input}
          id="chat-message"
          rows={3}
          maxLength={MAX_MESSAGE}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={keyDown}
          aria-describedby="chat-hint"
          className="block w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="chat-hint" className="text-xs text-muted-foreground">
            Enter để gửi, Shift+Enter để xuống dòng · <span className="tabular">{draft.length}/{MAX_MESSAGE}</span> ký tự
          </p>
          <Button type="submit" className="min-h-11 px-4" disabled={chat.isPending || !draft.trim()}>
            <Send aria-hidden />
            {chat.isPending ? 'Đang gửi…' : 'Gửi'}
          </Button>
        </div>
      </form>
      <div ref={bottom} />
    </>
  )
}

export function ChatPage() {
  const { user } = useAuth()
  const [conversation, setConversation] = useState(0)
  const storageKey = chatStorageKey(user?.id ?? 'anonymous')
  const reset = () => {
    saveExchanges(sessionStore(), storageKey, [])
    setConversation((n) => n + 1)
  }
  return (
    <div className="max-w-5xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Trợ lý sức khỏe</h1>
        <p className="text-sm text-muted-foreground">Hỏi về tư thế ngồi, mỏi mắt, ngồi lâu hoặc số liệu của chính bạn.</p>
      </div>
      <p role="note" className="flex items-start gap-2 rounded-lg border bg-accent px-4 py-3 text-sm">
        <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>
          <strong className="font-medium">Thông tin tham khảo dựa trên nghiên cứu, không chẩn đoán, không thay thế bác sĩ.</strong>{' '}
          Cuộc trò chuyện được giữ khi tải lại trang và tự xóa khi đóng tab hoặc đăng xuất.
        </span>
      </p>
      {CHAT_MOCK && <p className="text-sm font-medium">Đang dùng dữ liệu giả (VITE_CHAT_MOCK): câu trả lời không phải của trợ lý thật.</p>}
      <Conversation key={`${storageKey}:${conversation}`} storageKey={storageKey} onReset={reset} />
    </div>
  )
}
