import { CheckCircleTwoTone, ClockCircleTwoTone, LoginOutlined, LogoutOutlined } from '@ant-design/icons'
import { Button, Card, Col, Descriptions, Divider, Flex, Row, Skeleton, Tag } from 'antd'
import type { Attendance } from '../api/types'
import { formatDuration, formatTime } from './format'
import { LiveClock } from './LiveClock'
import { PhotoPreview } from './PhotoPreview'

type Status = 'not-checked-in' | 'working' | 'done'

const STATUS: Record<Status, { color: string; label: string }> = {
  'not-checked-in': { color: 'default', label: 'Not checked in' },
  working: { color: 'processing', label: 'Working' },
  done: { color: 'success', label: 'Checked out' },
}

interface Props {
  record: Attendance | null | undefined
  loading: boolean
  onCheckIn: () => void
  onCheckOut: () => void
}

/** Today's attendance at a glance with the single action that is valid right now. */
export function AttendanceStatusCard({ record, loading, onCheckIn, onCheckOut }: Props) {
  const status: Status = !record ? 'not-checked-in' : record.checkOutAt ? 'done' : 'working'

  return (
    <Card>
      <Flex justify="space-between" align="center" wrap gap={16}>
        <LiveClock />
        <Tag color={STATUS[status].color} style={{ fontSize: 14, padding: '4px 12px' }}>
          {STATUS[status].label}
        </Tag>
      </Flex>
      <Divider />
      {loading ? (
        <Skeleton active />
      ) : (
        <Row gutter={[24, 24]} align="middle">
          <Col xs={24} md={14}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Check-in">{formatTime(record?.checkInAt ?? null)}</Descriptions.Item>
              <Descriptions.Item label="Check-out">{formatTime(record?.checkOutAt ?? null)}</Descriptions.Item>
              <Descriptions.Item label="Duration">
                {record ? formatDuration(record.checkInAt, record.checkOutAt) : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="Notes">{record?.notes || '-'}</Descriptions.Item>
            </Descriptions>
          </Col>
          <Col xs={24} md={10}>
            <Flex gap={24} justify="center">
              <PhotoPreview file={record?.checkInPhoto ?? null} label="Check-in" size={88} />
              <PhotoPreview file={record?.checkOutPhoto ?? null} label="Check-out" size={88} />
            </Flex>
          </Col>
          <Col span={24}>
            {status === 'not-checked-in' && (
              <Button type="primary" size="large" block icon={<LoginOutlined />} onClick={onCheckIn}>
                Check in now
              </Button>
            )}
            {status === 'working' && (
              <Button size="large" block icon={<LogoutOutlined />} onClick={onCheckOut}>
                Check out
              </Button>
            )}
            {status === 'done' && (
              <Flex justify="center" gap={8} align="center">
                <CheckCircleTwoTone twoToneColor="#16a34a" /> Attendance for today is complete. See you tomorrow!
              </Flex>
            )}
          </Col>
        </Row>
      )}
      {status === 'not-checked-in' && !loading && (
        <Flex gap={8} align="center" style={{ marginTop: 16, color: 'rgba(0,0,0,0.45)' }}>
          <ClockCircleTwoTone /> Date and time are recorded by the server when you submit.
        </Flex>
      )}
    </Card>
  )
}
