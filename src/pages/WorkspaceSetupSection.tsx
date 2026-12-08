import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
  saveDesk, setupKey, useWorkspaceSetup, type RegisteredDevice, type SetupStep, type Workspace,
} from '@/lib/api/workspaces'
import { formatDateTime } from '@/lib/time'

const selectClass = 'min-h-11 min-w-0 rounded-md border bg-background px-3 text-sm'
const pending: SetupStep = { status: 'PENDING', confirmedAt: null }
const labels = { PENDING: 'Chưa hoàn thành', COMPLETE: 'Hoàn thành', RECHECK: 'Cần kiểm tra lại' }

export function WorkspaceSetupSection({ workspaces, devices, defaultDeviceKey }: {
  workspaces: Workspace[]
  devices: RegisteredDevice[]
  defaultDeviceKey?: string | null
}) {
  const [selected, setSelected] = useState('')
  const active = workspaces.filter(item => item.status === 'ACTIVE')
  const workspace = active.find(item => item.workspaceId === selected) ?? active[0]

  return <section aria-labelledby="workspace-setup-title" className="space-y-4 rounded-xl border bg-card p-5">
    <h2 id="workspace-setup-title" className="font-semibold">Thiết lập bàn làm việc</h2>
    {workspace ? <>
      <label className="flex max-w-sm flex-col gap-2 text-sm">
        Vị trí
        <select className={selectClass} value={workspace.workspaceId} onChange={event => setSelected(event.target.value)}>
          {active.map(item => <option key={item.workspaceId} value={item.workspaceId}>{item.name}</option>)}
        </select>
      </label>
      <SetupChecklist key={workspace.workspaceId} workspace={workspace} devices={devices} defaultDeviceKey={defaultDeviceKey} />
    </> : <p className="text-sm text-muted-foreground">Thêm vị trí trong mục Chỗ làm việc để bắt đầu.</p>}
  </section>
}

function SetupChecklist({ workspace, devices, defaultDeviceKey }: {
  workspace: Workspace
  devices: RegisteredDevice[]
  defaultDeviceKey?: string | null
}) {
  const id = workspace.workspaceId
  const [selected, setSelected] = useState('')
  const summary = useWorkspaceSetup(id)
  const candidates = devices.filter(device => summary.data?.devices.includes(device.deviceKey))
  const device = candidates.find(item => item.deviceKey === selected)
    ?? candidates.find(item => item.deviceKey === defaultDeviceKey)
    ?? candidates.find(item => item.workspaceId === id)
    ?? candidates[0]

  return <>
    <label className="flex max-w-sm flex-col gap-2 text-sm">
      Máy đang chọn
      <select className={selectClass} disabled={!device} value={device?.deviceKey ?? ''} onChange={event => setSelected(event.target.value)}>
        {!device && <option value="">Chưa có máy cho vị trí này</option>}
        {candidates.map(item => <option key={item.deviceKey} value={item.deviceKey}>{item.name}</option>)}
      </select>
    </label>
    <SetupSteps key={device?.deviceKey ?? ''} workspaceId={id} deviceKey={device?.deviceKey} />
  </>
}

function SetupSteps({ workspaceId, deviceKey }: { workspaceId: string; deviceKey?: string }) {
  const checklist = useWorkspaceSetup(workspaceId, deviceKey)
  const queryClient = useQueryClient()
  const deskWrite = useMutation({
    mutationFn: (complete: boolean) => saveDesk(workspaceId, complete),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: setupKey(workspaceId) }),
  })
  const data = checklist.data
  const desk = data?.desk ?? pending
  const camera = data?.technical?.camera ?? pending
  const calibration = data?.technical?.calibration ?? pending
  const ready = [desk, camera, calibration].every(step => step.status === 'COMPLETE')
  const cameraInstruction = 'Trên Desktop, mở Thiết lập camera, bấm Kiểm tra hình rồi Lưu và tiếp tục.'
  const calibrationInstruction = 'Trên Desktop, ngồi thẳng và giữ yên khi hiệu chỉnh. Nếu cần, bấm Hiệu chỉnh lại.'
  const next = desk.status !== 'COMPLETE' ? 'Chỉnh bàn ghế và màn hình, rồi xác nhận bên dưới.'
    : !deviceKey ? 'Trên Desktop, mở Vị trí làm việc rồi chọn vị trí này để gán máy.'
    : camera.status !== 'COMPLETE' ? cameraInstruction
    : calibration.status !== 'COMPLETE' ? calibrationInstruction
    : 'Bạn có thể bắt đầu theo dõi tư thế trên máy này.'

  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      {data && !checklist.isError && <p role="status" className="font-medium">{ready ? 'Sẵn sàng' : 'Đang thiết lập'}</p>}
      <Button className="min-h-11" variant="outline" disabled={checklist.isFetching}
        onClick={() => void queryClient.invalidateQueries({ queryKey: setupKey(workspaceId) })}>
        {checklist.isFetching ? 'Đang tải…' : 'Làm mới'}
      </Button>
    </div>
    {checklist.isError && <p role="alert" className="text-sm text-destructive">Chưa tải được checklist. Bấm Làm mới để thử lại.</p>}
    {data && !checklist.isError && <>
      <ol className="divide-y rounded-lg border px-4">
        <SetupRow title="Chuẩn bị bàn ghế và màn hình" step={desk}>
          <Button className="min-h-11" variant={desk.status === 'COMPLETE' ? 'outline' : 'default'}
            disabled={deskWrite.isPending} onClick={() => deskWrite.mutate(desk.status !== 'COMPLETE')}>
            {deskWrite.isPending ? 'Đang lưu…' : desk.status === 'COMPLETE' ? 'Bỏ đánh dấu' : 'Đánh dấu đã hoàn thành'}
          </Button>
        </SetupRow>
        <SetupRow title="Kiểm tra camera" step={camera}
          instruction={deviceKey && camera.status !== 'COMPLETE' ? cameraInstruction : undefined} />
        <SetupRow title="Hiệu chỉnh tư thế" step={calibration}
          instruction={deviceKey && calibration.status !== 'COMPLETE' ? calibrationInstruction : undefined} />
      </ol>
      {deskWrite.isError && <p role="alert" className="text-sm text-destructive">Chưa lưu được bước bàn ghế. Thử lại.</p>}
      <p className="text-sm">Việc tiếp theo — {next}</p>
    </>}
  </div>
}

function SetupRow({ title, step, instruction, children }: {
  title: string
  step: SetupStep
  instruction?: string
  children?: React.ReactNode
}) {
  return <li className="flex flex-wrap items-center justify-between gap-3 py-3">
    <div className="space-y-1">
      <p className="font-medium">{title}</p>
      <p className="text-sm">{labels[step.status]}</p>
      {step.confirmedAt && <p className="text-sm text-muted-foreground">Xác nhận gần nhất {formatDateTime(step.confirmedAt)}</p>}
      {instruction && <p className="text-sm text-muted-foreground">{instruction}</p>}
    </div>
    {children}
  </li>
}
