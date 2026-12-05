import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  App,
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Skeleton,
  Table,
  TimePicker,
  Tooltip,
  Typography,
} from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { useHolidays, useSchedule } from '../api/queries'
import type { Holiday, WorkSchedule } from '../api/types'
import { PageHeader } from '../components/PageHeader'

const DAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 0, label: 'Sunday' },
]

/** Admin HRD settings: working hours, late tolerance, working days and public holidays. */
export function WorkSchedulePage() {
  return (
    <>
      <PageHeader title="Work schedule" subtitle="Working hours and holidays used for late and absence tracking" />
      <Row gutter={[24, 24]}>
        <Col xs={24} xl={9}>
          <ScheduleForm />
        </Col>
        <Col xs={24} xl={15}>
          <HolidayList />
        </Col>
      </Row>
    </>
  )
}

interface ScheduleFormValues {
  workStartTime: Dayjs
  lateToleranceMinutes: number
  workDays: number[]
}

function ScheduleForm() {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const schedule = useSchedule()
  const save = useMutation({
    mutationFn: (v: ScheduleFormValues) => api.updateSchedule({ ...v, workStartTime: v.workStartTime.format('HH:mm') }),
    onSuccess: (data: WorkSchedule) => {
      queryClient.setQueryData(['schedule'], data)
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      message.success('Work schedule saved')
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Card title="Working hours">
      {schedule.data ? (
        <Form<ScheduleFormValues>
          layout="vertical"
          requiredMark={false}
          initialValues={{ ...schedule.data, workStartTime: dayjs(schedule.data.workStartTime, 'HH:mm') }}
          onFinish={(v) => save.mutate(v)}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="workStartTime" label="Work starts at" rules={[{ required: true }]}>
                <TimePicker format="HH:mm" minuteStep={5} style={{ width: '100%' }} allowClear={false} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="lateToleranceMinutes"
                label="Late tolerance"
                rules={[{ required: true }]}
                tooltip="Clock-ins within this many minutes after the start time still count as on time"
              >
                <InputNumber min={0} max={240} suffix="min" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="workDays"
            label="Working days"
            rules={[{ required: true, type: 'array', min: 1, message: 'Choose at least one working day' }]}
            extra="A missing clock-in on a past working day is shown as absent."
          >
            <Checkbox.Group options={DAYS} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }} />
          </Form.Item>
          <Flex justify="space-between" align="center">
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Last updated {dayjs(schedule.data.updatedAt).format('D MMM YYYY HH:mm')}
            </Typography.Text>
            <Button type="primary" htmlType="submit" loading={save.isPending}>
              Save schedule
            </Button>
          </Flex>
        </Form>
      ) : (
        <Skeleton active />
      )}
    </Card>
  )
}

function HolidayList() {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [year, setYear] = useState(dayjs().year())
  const [editing, setEditing] = useState<Holiday | 'new' | null>(null)
  const holidays = useHolidays(`${year}-01-01`, `${year}-12-31`)
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['holidays'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }
  const remove = useMutation({
    mutationFn: api.deleteHoliday,
    onSuccess: () => {
      message.success('Holiday removed')
      refresh()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Card
      title="Public holidays"
      extra={
        <Flex gap={8}>
          <Select
            value={year}
            onChange={setYear}
            options={[-1, 0, 1].map((d) => ({ value: dayjs().year() + d, label: dayjs().year() + d }))}
            style={{ width: 96 }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
            Add holiday
          </Button>
        </Flex>
      }
      styles={{ body: { padding: 0 } }}
    >
      <Table<Holiday>
        rowKey="id"
        loading={holidays.isFetching}
        dataSource={holidays.data}
        pagination={false}
        locale={{ emptyText: `No holidays set for ${year}` }}
        columns={[
          { title: 'Date', dataIndex: 'date', width: 180, render: (d: string) => dayjs(d).format('ddd, D MMM YYYY') },
          { title: 'Holiday', dataIndex: 'name' },
          {
            title: 'Actions',
            key: 'actions',
            width: 100,
            render: (_, h) => (
              <Flex gap={4}>
                <Tooltip title="Edit">
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    aria-label={`Edit ${h.name}`}
                    onClick={() => setEditing(h)}
                  />
                </Tooltip>
                <Popconfirm
                  title="Remove holiday"
                  description={`Remove ${h.name}?`}
                  okText="Remove"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => remove.mutateAsync(h.id)}
                >
                  <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${h.name}`} />
                </Popconfirm>
              </Flex>
            ),
          },
        ]}
      />
      {editing && (
        <HolidayModal holiday={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />
      )}
    </Card>
  )
}

function HolidayModal({
  holiday,
  onClose,
  onSaved,
}: {
  holiday: Holiday | null
  onClose: () => void
  onSaved: () => void
}) {
  const { message } = App.useApp()
  const [form] = Form.useForm<{ date: Dayjs; name: string }>()
  const save = useMutation({
    mutationFn: ({ date, name }: { date: Dayjs; name: string }) => {
      const input = { date: date.format('YYYY-MM-DD'), name: name.trim() }
      return holiday ? api.updateHoliday(holiday.id, input) : api.createHoliday(input)
    },
    onSuccess: () => {
      message.success(holiday ? 'Holiday updated' : 'Holiday added')
      onSaved()
      onClose()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Modal
      open
      title={holiday ? 'Edit holiday' : 'Add holiday'}
      okText="Save"
      onCancel={onClose}
      onOk={() => form.submit()}
      okButtonProps={{ loading: save.isPending }}
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={holiday ? { date: dayjs(holiday.date), name: holiday.name } : undefined}
        onFinish={(v) => save.mutate(v)}
      >
        <Form.Item name="date" label="Date" rules={[{ required: true, message: 'Choose a date' }]}>
          <DatePicker style={{ width: '100%' }} format="ddd, D MMM YYYY" />
        </Form.Item>
        <Form.Item name="name" label="Name" rules={[{ required: true, min: 2, max: 100 }]}>
          <Input placeholder="e.g. Independence Day" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
