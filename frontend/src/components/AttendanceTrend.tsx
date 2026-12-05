import { Flex, theme, Tooltip, Typography } from 'antd'
import dayjs from 'dayjs'
import type { AdminDashboard } from '../api/types'
import { useT } from '../i18n/preferences'

const HEIGHT = 140
const LATE_COLOR = '#f59e0b'

/** Small bar chart of attendance per day; the darker part of a bar is the late share. */
export function AttendanceTrend({ trend, total }: { trend: AdminDashboard['trend']; total: number }) {
  const t = useT()
  const { token } = theme.useToken()
  const max = Math.max(total, ...trend.map((d) => d.present), 1)
  const offDay = `repeating-linear-gradient(45deg,${token.colorFillTertiary},${token.colorFillTertiary} 4px,transparent 4px,transparent 8px)`
  const legend = [
    { color: token.colorPrimary, label: t.dashboard.onTime },
    { color: LATE_COLOR, label: t.common.late },
  ]
  return (
    <>
      <Flex gap={12} align="flex-end" style={{ height: HEIGHT + 44 }} role="img" aria-label={t.dashboard.trendAria}>
        {trend.map((d) => {
          const onTime = d.present - d.late
          const label = dayjs(d.date).format('ddd D MMM')
          return (
            <Flex key={d.date} vertical align="center" gap={6} style={{ flex: 1 }}>
              <Tooltip
                title={d.isWorkday ? t.dashboard.trendDay(label, d.present, d.late) : t.dashboard.trendOff(label)}
              >
                <Flex
                  vertical
                  justify="flex-end"
                  style={{
                    width: '100%',
                    maxWidth: 40,
                    height: HEIGHT,
                    borderRadius: 6,
                    background: d.isWorkday ? token.colorFillSecondary : offDay,
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ height: (d.late / max) * HEIGHT, background: LATE_COLOR }} />
                  <div style={{ height: (onTime / max) * HEIGHT, background: token.colorPrimary }} />
                </Flex>
              </Tooltip>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {dayjs(d.date).format('dd')}
              </Typography.Text>
            </Flex>
          )
        })}
      </Flex>
      <Flex gap={16} style={{ marginTop: 8 }}>
        {legend.map((l) => (
          <Typography.Text key={l.label} type="secondary" style={{ fontSize: 12 }}>
            <span style={{ color: l.color }}>■</span> {l.label}
          </Typography.Text>
        ))}
      </Flex>
    </>
  )
}
