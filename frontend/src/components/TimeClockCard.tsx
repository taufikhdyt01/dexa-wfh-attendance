import {
  CheckCircleTwoTone,
  CoffeeOutlined,
  EnvironmentOutlined,
  InfoCircleOutlined,
  LoginOutlined,
  LogoutOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Flex,
  Form,
  Input,
  Modal,
  Row,
  Skeleton,
  Statistic,
  Tag,
  Typography,
} from 'antd'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { useSchedule } from '../api/queries'
import { CameraCapture } from './CameraCapture'
import { formatMinutes, formatTime, liveDurations } from './format'
import { LiveClock, useNow } from './LiveClock'
import { PhotoPreview } from './PhotoPreview'
import { useGeolocation } from './useGeolocation'

type Status = 'idle' | 'working' | 'break' | 'done'

const STATUS: Record<Status, { color: string; label: string }> = {
  idle: { color: 'default', label: 'Not clocked in' },
  working: { color: 'processing', label: 'Working' },
  break: { color: 'warning', label: 'On break' },
  done: { color: 'success', label: 'Clocked out' },
}

/** Today's time clock: clock in, take breaks and clock out, with live work and break totals. */
export function TimeClockCard() {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const now = useNow(15_000)
  const schedule = useSchedule()
  const today = useQuery({ queryKey: ['attendance', 'today'], queryFn: api.today })
  const [photoAction, setPhotoAction] = useState<'clock-in' | 'clock-out' | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const geo = useGeolocation(!!photoAction)

  const record = today.data
  const live = record ? liveDurations(record, now) : null
  const status: Status = !record ? 'idle' : record.clockOutAt ? 'done' : live?.onBreak ? 'break' : 'working'

  const done = (text: string) => {
    message.success(text)
    queryClient.invalidateQueries({ queryKey: ['attendance'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const closeModal = () => {
    setPhotoAction(null)
    setPhoto(null)
    setNotes('')
  }

  const submitPhoto = useMutation({
    mutationFn: () => {
      const location = geo.status === 'ready' ? geo.location : null
      return photoAction === 'clock-in' ? api.clockIn(photo!, location, notes.trim()) : api.clockOut(photo!, location)
    },
    onSuccess: () => {
      done(photoAction === 'clock-in' ? 'Clocked in. Have a productive day!' : 'Clocked out. Great work today!')
      closeModal()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  const toggleBreak = useMutation({
    mutationFn: () => (status === 'break' ? api.endBreak() : api.startBreak()),
    onSuccess: () => done(status === 'break' ? 'Welcome back!' : 'Enjoy your break'),
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Card
      title="Time clock"
      extra={<Tag color={STATUS[status].color}>{STATUS[status].label}</Tag>}
      style={{ height: '100%' }}
    >
      <Flex justify="space-between" align="flex-end" wrap gap={16}>
        <LiveClock />
        {schedule.data && (
          <Typography.Text type="secondary">
            <InfoCircleOutlined /> Work starts at {schedule.data.workStartTime}
            {schedule.data.lateToleranceMinutes > 0 && ` (+${schedule.data.lateToleranceMinutes} min tolerance)`}
          </Typography.Text>
        )}
      </Flex>
      <Divider style={{ margin: '16px 0' }} />

      {today.isPending ? (
        <Skeleton active />
      ) : (
        <>
          <Row gutter={[16, 16]}>
            <Col xs={12} sm={6}>
              <Statistic title="Clock in" value={formatTime(record?.clockInAt)} />
              {record?.isLate && <Tag color="error">Late</Tag>}
            </Col>
            <Col xs={12} sm={6}>
              <Statistic title="Clock out" value={formatTime(record?.clockOutAt)} />
            </Col>
            <Col xs={12} sm={6}>
              <Statistic title="Break" value={live ? formatMinutes(live.breakMinutes) : '-'} />
            </Col>
            <Col xs={12} sm={6}>
              <Statistic title="Work time" value={live ? formatMinutes(live.workMinutes) : '-'} />
            </Col>
          </Row>

          {record && (
            <Flex gap={16} style={{ marginTop: 16 }} align="center" wrap>
              <PhotoPreview file={record.clockInPhoto} label="Clock-in" size={56} />
              {record.clockOutPhoto && <PhotoPreview file={record.clockOutPhoto} label="Clock-out" size={56} />}
              {record.notes && (
                <Typography.Text type="secondary" style={{ flex: 1, minWidth: 160 }}>
                  “{record.notes}”
                </Typography.Text>
              )}
            </Flex>
          )}

          <div style={{ marginTop: 20 }}>
            {status === 'idle' && (
              <Button
                type="primary"
                size="large"
                block
                icon={<LoginOutlined />}
                onClick={() => setPhotoAction('clock-in')}
              >
                Clock in
              </Button>
            )}
            {(status === 'working' || status === 'break') && (
              <Flex gap={12}>
                <Button
                  size="large"
                  block
                  icon={status === 'break' ? <PlayCircleOutlined /> : <CoffeeOutlined />}
                  loading={toggleBreak.isPending}
                  onClick={() => toggleBreak.mutate()}
                >
                  {status === 'break' ? 'End break' : 'Take a break'}
                </Button>
                <Button size="large" block danger icon={<LogoutOutlined />} onClick={() => setPhotoAction('clock-out')}>
                  Clock out
                </Button>
              </Flex>
            )}
            {status === 'done' && (
              <Flex justify="center" gap={8} align="center">
                <CheckCircleTwoTone twoToneColor="#16a34a" /> You are done for today. See you tomorrow!
              </Flex>
            )}
          </div>
        </>
      )}

      <Modal
        title={photoAction === 'clock-in' ? 'Clock in' : 'Clock out'}
        open={!!photoAction}
        onCancel={closeModal}
        onOk={() => submitPhoto.mutate()}
        okText={photoAction === 'clock-in' ? 'Submit clock-in' : 'Submit clock-out'}
        okButtonProps={{ disabled: !photo, loading: submitPhoto.isPending }}
        destroyOnHidden
        width={520}
      >
        <Form layout="vertical">
          <Form.Item
            label="Photo proof of working from home"
            required
            extra={status === 'break' ? 'Your current break will end automatically.' : undefined}
          >
            <CameraCapture value={photo} onChange={setPhoto} />
          </Form.Item>
          <Form.Item label="Location (optional)">
            <Typography.Text type={geo.status === 'ready' ? 'success' : 'secondary'}>
              <EnvironmentOutlined /> {geo.status === 'locating' && 'Getting your location…'}
              {geo.status === 'ready' && `Location captured (±${geo.location.accuracy ?? '?'} m)`}
              {geo.status === 'unavailable' && `${geo.reason}. You can still continue.`}
            </Typography.Text>
          </Form.Item>
          {photoAction === 'clock-in' && (
            <Form.Item label="Notes (optional)">
              <Input.TextArea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={255}
                showCount
                rows={2}
                placeholder="e.g. Working on sprint tasks"
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </Card>
  )
}
