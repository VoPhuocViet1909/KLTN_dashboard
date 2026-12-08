// Thang tuần tự màu xanh theo bảng màu hiện tại. 5 bậc cố định để so sánh được giữa các tuần.
export const SCORE_STEPS = [
  { min: 0, label: 'dưới 60', color: 'light-dark(#b7d3f6, #4373ae)' },
  { min: 60, label: '60–69', color: 'light-dark(#6da7ec, #528bd1)' },
  { min: 70, label: '70–79', color: 'light-dark(#2a78d6, #6ba8ee)' },
  { min: 80, label: '80–89', color: 'light-dark(#1c5cab, #9ac4f5)' },
  { min: 90, label: 'từ 90', color: 'light-dark(#104281, #c4dfff)' },
]

export const WEEKDAY_LABEL = ['', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật']
export const WEEKDAY_SHORT = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export const stepFor = (score: number) => [...SCORE_STEPS].reverse().find((s) => score >= s.min)!

export const hourRange = (h: number) => `${String(h).padStart(2, '0')}:00–${String(h + 1).padStart(2, '0')}:00`
