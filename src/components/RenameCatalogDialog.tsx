import { useId, useState } from 'react'
import { toast } from 'sonner'
import { NameCreateForm } from '@/components/NameCreateForm'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toApiError } from '@/lib/api/errors'

export function RenameCatalogDialog({ name, noun, save, pending }: {
  name: string
  noun: 'tổ chức' | 'phòng ban'
  save: (name: string) => Promise<unknown>
  pending: boolean
}) {
  const id = useId()
  const [open, setOpen] = useState(false)

  async function rename(value: string) {
    try {
      await save(value)
      setOpen(false)
      toast.success(`Đã lưu tên ${noun}.`)
      return null
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.code === 'NAME_TAKEN') return `Đã có ${noun} tên này.`
      return apiError.fieldErrors.name || apiError.message
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => { if (!pending) setOpen(value) }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="min-h-11" aria-label={`Đổi tên ${noun} ${name}`}>
          Đổi tên
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>Đổi tên {noun}</DialogTitle>
          <DialogDescription>Tên hiện tại: {name}</DialogDescription>
        </DialogHeader>
        <NameCreateForm id={id} label="Tên mới" noun={noun} initialName={name}
          submitLabel="Lưu tên" pendingLabel="Đang lưu…" onSubmit={rename} />
      </DialogContent>
    </Dialog>
  )
}
