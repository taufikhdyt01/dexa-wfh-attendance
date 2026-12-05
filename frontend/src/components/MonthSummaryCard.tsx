import { Card, Col, Row, Statistic, theme } from 'antd'
import { useT } from '../i18n/preferences'
import type { MonthSummary } from './attendance-status'
import { formatMinutes } from './format'

/** Monthly attendance figures: present, late, on leave, absent, total work time and average clock-in. */
export function MonthSummaryCard({
  title,
  summary,
  loading,
}: {
  title: string
  summary: MonthSummary
  loading?: boolean
}) {
  const t = useT()
  const { token } = theme.useToken()
  const warn = (n: number) => (n ? token.colorError : undefined)
  const items = [
    { title: t.summary.present, value: summary.present, days: true },
    { title: t.summary.late, value: summary.late, days: true, color: warn(summary.late) },
    { title: t.summary.onLeave, value: summary.leave, days: true },
    { title: t.summary.absent, value: summary.absent, days: true, color: warn(summary.absent) },
    { title: t.summary.workTime, value: formatMinutes(summary.workMinutes) },
    { title: t.summary.avgClockIn, value: summary.averageClockIn ?? '-' },
  ]
  return (
    <Card title={title} loading={loading} style={{ height: '100%' }}>
      <Row gutter={[16, 20]}>
        {items.map((item) => (
          <Col key={item.title} flex="1 1 150px">
            <Statistic
              title={item.title}
              value={item.value}
              suffix={item.days && typeof item.value === 'number' ? t.common.dayUnit(item.value) : undefined}
              styles={{ content: { color: item.color, fontSize: 22 } }}
            />
          </Col>
        ))}
      </Row>
    </Card>
  )
}
