import { Flex, Tooltip, Typography } from 'antd'
import dayjs from 'dayjs'
import type { AdminDashboard } from '../api/types'

const HEIGHT = 140

/** Small bar chart of attendance per day; the darker part of a bar is the late share. */
export function AttendanceTrend({ trend, total }: { trend: AdminDashboard['trend']; total: number }) {
  const max = Math.max(total, ...trend.map((d) => d.present), 1)
  return (
    <Flex
      gap={12}
      align="flex-end"
      style={{ height: HEIGHT + 44 }}
      role="img"
      aria-label="Attendance over the last 7 days"
    >
      {trend.map((d) => {
        const onTime = d.present - d.late
        return (
          <Flex key={d.date} vertical align="center" gap={6} style={{ flex: 1 }}>
            <Tooltip
              title={
                d.isWorkday
                  ? `${dayjs(d.date).format('ddd D MMM')}: ${d.present} present, ${d.late} late`
                  : `${dayjs(d.date).format('ddd D MMM')}: non-working day`
              }
            >
              <Flex
                vertical
                justify="flex-end"
                style={{
                  width: '100%',
                  maxWidth: 40,
                  height: HEIGHT,
                  borderRadius: 6,
                  background: d.isWorkday
                    ? '#eef2ff'
                    : 'repeating-linear-gradient(45deg,#f5f5f5,#f5f5f5 4px,#fafafa 4px,#fafafa 8px)',
                  overflow: 'hidden',
                }}
              >
                <div style={{ height: (d.late / max) * HEIGHT, background: '#f59e0b' }} />
                <div style={{ height: (onTime / max) * HEIGHT, background: '#1d4ed8' }} />
              </Flex>
            </Tooltip>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {dayjs(d.date).format('dd')}
            </Typography.Text>
          </Flex>
        )
      })}
    </Flex>
  )
}
