import { DatePicker } from 'antd'
import dayjs from 'dayjs'

const { RangePicker } = DatePicker

export interface DateRange {
  dateFrom?: string
  dateTo?: string
}

/** Inclusive date range picker that speaks the API's YYYY-MM-DD strings. */
export function DateRangeFilter({ value, onChange }: { value: DateRange; onChange: (range: DateRange) => void }) {
  return (
    <RangePicker
      allowClear
      value={value.dateFrom && value.dateTo ? [dayjs(value.dateFrom), dayjs(value.dateTo)] : null}
      onChange={(range) =>
        onChange({ dateFrom: range?.[0]?.format('YYYY-MM-DD'), dateTo: range?.[1]?.format('YYYY-MM-DD') })
      }
      presets={[
        { label: 'Today', value: [dayjs(), dayjs()] },
        { label: 'Last 7 days', value: [dayjs().subtract(6, 'day'), dayjs()] },
        { label: 'This month', value: [dayjs().startOf('month'), dayjs()] },
      ]}
    />
  )
}
