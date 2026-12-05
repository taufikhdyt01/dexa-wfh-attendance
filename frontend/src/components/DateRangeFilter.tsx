import { DatePicker } from 'antd'
import dayjs from 'dayjs'
import type { DateRange } from '../api/types'
import { useT } from '../i18n/preferences'

const { RangePicker } = DatePicker

/** Inclusive date range picker that speaks the API's YYYY-MM-DD strings. */
export function DateRangeFilter({ value, onChange }: { value: DateRange; onChange: (range: DateRange) => void }) {
  const t = useT()
  return (
    <RangePicker
      allowClear
      value={value.dateFrom && value.dateTo ? [dayjs(value.dateFrom), dayjs(value.dateTo)] : null}
      onChange={(range) =>
        onChange({ dateFrom: range?.[0]?.format('YYYY-MM-DD'), dateTo: range?.[1]?.format('YYYY-MM-DD') })
      }
      presets={[
        { label: t.common.today, value: [dayjs(), dayjs()] },
        { label: t.common.lastSevenDays, value: [dayjs().subtract(6, 'day'), dayjs()] },
        { label: t.common.thisMonth, value: [dayjs().startOf('month'), dayjs()] },
      ]}
    />
  )
}
