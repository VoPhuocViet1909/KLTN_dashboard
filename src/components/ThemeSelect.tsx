import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const modes = [
  { value: 'light', label: 'Sáng', Icon: Sun },
  { value: 'dark', label: 'Tối', Icon: Moon },
  { value: 'system', label: 'Theo hệ thống', Icon: Monitor },
]

export function ThemeSelect() {
  const { theme, setTheme } = useTheme()
  const selected = modes.find((mode) => mode.value === theme) ?? modes[2]

  return (
    <Select value={selected.value} onValueChange={setTheme}>
      <SelectTrigger aria-label="Giao diện" title={`Giao diện · ${selected.label}`} className="min-h-11 min-w-11 shrink-0 bg-background">
        <SelectValue>
          <selected.Icon aria-hidden />
          <span className="sr-only">{selected.label}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {modes.map(({ value, label, Icon }) => (
          <SelectItem key={value} value={value} className="min-h-11">
            <Icon aria-hidden />
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
