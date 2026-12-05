import { Card, Col, Row, Statistic } from 'antd'
import type { MonthSummary } from './attendance-status'
import { formatMinutes } from './format'

/** Monthly attendance figures: present, late, absent, total work time and average clock-in. */
export function MonthSummaryCard({
  title,
  summary,
  loading,
}: {
  title: string
  summary: MonthSummary
  loading?: boolean
}) {
  const items = [
    { title: 'Present', value: summary.present, suffix: 'day' },
    { title: 'Late', value: summary.late, suffix: 'day', color: summary.late ? '#dc2626' : undefined },
    { title: 'On leave', value: summary.leave, suffix: 'day' },
    { title: 'Absent', value: summary.absent, suffix: 'day', color: summary.absent ? '#dc2626' : undefined },
    { title: 'Work time', value: formatMinutes(summary.workMinutes) },
    { title: 'Avg. clock in', value: summary.averageClockIn ?? '-' },
  ]
  return (
    <Card title={title} loading={loading} style={{ height: '100%' }}>
      <Row gutter={[16, 20]}>
        {items.map((item) => (
          <Col key={item.title} flex="1 1 150px">
            <Statistic
              title={item.title}
              value={item.value}
              suffix={item.suffix && (item.value === 1 ? item.suffix : `${item.suffix}s`)}
              styles={{ content: { color: item.color, fontSize: 22 } }}
            />
          </Col>
        ))}
      </Row>
    </Card>
  )
}
