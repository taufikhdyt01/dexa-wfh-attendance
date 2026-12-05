import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import {
  Alert,
  Badge,
  Button,
  Calendar,
  Drawer,
  Flex,
  Grid,
  Spin,
  Tag,
  theme,
  Typography,
  type GlobalToken,
} from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import type { Attendance } from '../api/types'
import { AttendanceDetail } from './AttendanceDetail'
import { CorrectionModal } from './CorrectionModal'
import { useT } from '../i18n/preferences'
import { DAY_KIND_COLOR, dayKind, type CalendarContext, type DayKind } from './attendance-status'
import { formatDate, formatTime } from './format'

const BADGE: Partial<Record<DayKind, 'success' | 'processing' | 'warning' | 'error' | 'default'>> = {
  present: 'success',
  working: 'processing',
  incomplete: 'warning',
  absent: 'error',
  pending: 'default',
}

const LEGEND: DayKind[] = ['present', 'working', 'incomplete', 'absent', 'leave', 'holiday', 'off']
const small = { fontSize: 12 }

/** Marker for one kind of day, shared by calendar cells and the legend. */
function KindMarker({ kind, label }: { kind: DayKind; label?: string }) {
  const t = useT()
  if (kind === 'holiday' || kind === 'leave') {
    return (
      <Tag color={DAY_KIND_COLOR[kind]} style={{ marginInlineEnd: 0, whiteSpace: 'normal', width: 'fit-content' }}>
        {label ?? t.dayKind[kind]}
      </Tag>
    )
  }
  if (kind === 'off') {
    return (
      <Typography.Text type="secondary" style={small}>
        {t.dayKind.off}
      </Typography.Text>
    )
  }
  return BADGE[kind] ? <Badge status={BADGE[kind]} text={<span style={small}>{t.dayKind[kind]}</span>} /> : null
}

/** Dot colours for the compact (phone) calendar, matching the legend's badges and tags. */
const dotColors = (token: GlobalToken): Partial<Record<DayKind, string>> => ({
  present: token.colorSuccess,
  working: token.colorPrimary,
  incomplete: token.colorWarning,
  absent: token.colorError,
  holiday: token.purple6,
  leave: token.cyan6,
})

function DayCell({
  date,
  record,
  ctx,
  compact,
}: {
  date: string
  record?: Attendance
  ctx: CalendarContext
  compact: boolean
}) {
  const t = useT()
  const { token } = theme.useToken()
  if (compact) {
    const color = dotColors(token)[dayKind(date, record, ctx)]
    return (
      <Flex justify="center" gap={3} style={{ paddingTop: 4 }}>
        {color && <span style={{ width: 8, height: 8, borderRadius: 4, background: color }} />}
        {record?.isLate && (
          <span style={{ width: 8, height: 8, borderRadius: 4, border: `2px solid ${token.colorError}` }} />
        )}
      </Flex>
    )
  }
  return (
    <Flex vertical gap={2} style={{ ...small, lineHeight: 1.4 }}>
      {record && (
        <Typography.Text style={{ ...small, fontVariantNumeric: 'tabular-nums' }}>
          {formatTime(record.clockInAt)} – {record.clockOutAt ? formatTime(record.clockOutAt) : '…'}
        </Typography.Text>
      )}
      <KindMarker
        kind={dayKind(date, record, ctx)}
        label={ctx.holidays.get(date) ?? (ctx.leaves.has(date) ? t.leaveType[ctx.leaves.get(date)!.type] : undefined)}
      />
      {record?.isLate && (
        <Tag color="error" style={{ marginInlineEnd: 0, width: 'fit-content' }}>
          {t.common.late}
        </Tag>
      )}
    </Flex>
  )
}

function MonthHeader({ month, onMonthChange }: { month: Dayjs; onMonthChange: (month: Dayjs) => void }) {
  const t = useT()
  return (
    <Flex justify="space-between" align="center" wrap gap={12} style={{ paddingBottom: 12 }}>
      <Flex align="center" gap={8}>
        <Button
          icon={<LeftOutlined />}
          aria-label={t.common.previousMonth}
          onClick={() => onMonthChange(month.subtract(1, 'month'))}
        />
        <Typography.Title level={4} style={{ margin: 0, minWidth: 170, textAlign: 'center' }}>
          {month.format('MMMM YYYY')}
        </Typography.Title>
        <Button
          icon={<RightOutlined />}
          aria-label={t.common.nextMonth}
          onClick={() => onMonthChange(month.add(1, 'month'))}
        />
        <Button onClick={() => onMonthChange(dayjs())}>{t.common.today}</Button>
      </Flex>
      <Flex gap={12} wrap align="center">
        {LEGEND.map((kind) => (
          <KindMarker key={kind} kind={kind} />
        ))}
      </Flex>
    </Flex>
  )
}

interface Props {
  month: Dayjs
  onMonthChange: (month: Dayjs) => void
  records: Attendance[] | undefined
  ctx: CalendarContext
  loading?: boolean
  /** The signed-in employee viewing their own calendar may ask HR to fix a missing clock-out. */
  allowCorrection?: boolean
}

function DayDetail({
  date,
  record,
  ctx,
  allowCorrection,
}: {
  date: string
  record?: Attendance
  ctx: CalendarContext
  allowCorrection?: boolean
}) {
  const t = useT()
  const [correcting, setCorrecting] = useState(false)
  const leave = ctx.leaves.get(date)
  if (!record) {
    return (
      <Typography.Paragraph type="secondary">
        {ctx.holidays.has(date)
          ? t.detail.publicHoliday(ctx.holidays.get(date)!)
          : leave
            ? `${t.leaveType[leave.type]}: ${leave.reason}`
            : t.detail.noRecord}
      </Typography.Paragraph>
    )
  }
  return (
    <Flex vertical gap={16}>
      {allowCorrection && dayKind(date, record, ctx) === 'incomplete' && (
        <Alert
          type="warning"
          showIcon
          title={t.detail.missingClockOut}
          action={
            <Button size="small" onClick={() => setCorrecting(true)}>
              {t.detail.requestCorrection}
            </Button>
          }
        />
      )}
      <AttendanceDetail record={record} />
      {correcting && <CorrectionModal record={record} onClose={() => setCorrecting(false)} />}
    </Flex>
  )
}

/** Month view with clock-in/out times per day; absences, holidays and days off are marked, a click opens the details. */
export function AttendanceCalendar({ month, onMonthChange, records, ctx, loading, allowCorrection }: Props) {
  const t = useT()
  // Phones get coloured dots instead of text; tapping a day still opens the full details.
  const compact = !Grid.useBreakpoint().md
  const [selected, setSelected] = useState<string | null>(null)
  const byDate = new Map(records?.map((r) => [r.attendanceDate, r]))
  const selectedRecord = selected ? byDate.get(selected) : undefined
  const selectedKind = selected ? dayKind(selected, selectedRecord, ctx) : null

  return (
    <Spin spinning={!!loading}>
      <Calendar
        value={month}
        onPanelChange={onMonthChange}
        onSelect={(d, { source }) => {
          if (source === 'date' && d.isSame(month, 'month')) setSelected(d.format('YYYY-MM-DD'))
        }}
        cellRender={(date, info) => {
          if (info.type !== 'date') return info.originNode
          const key = date.format('YYYY-MM-DD')
          return date.isSame(month, 'month') ? (
            <DayCell date={key} record={byDate.get(key)} ctx={ctx} compact={compact} />
          ) : null
        }}
        headerRender={() => <MonthHeader month={month} onMonthChange={onMonthChange} />}
      />
      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected && formatDate(selected)}
        size={420}
        extra={
          selectedKind &&
          t.dayKind[selectedKind] && <Tag color={DAY_KIND_COLOR[selectedKind]}>{t.dayKind[selectedKind]}</Tag>
        }
      >
        {selected && (
          <DayDetail
            key={selected}
            date={selected}
            record={selectedRecord}
            ctx={ctx}
            allowCorrection={allowCorrection}
          />
        )}
      </Drawer>
    </Spin>
  )
}
