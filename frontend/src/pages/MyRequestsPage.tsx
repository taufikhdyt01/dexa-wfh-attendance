import { FieldTimeOutlined, PlusOutlined, SolutionOutlined } from '@ant-design/icons'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  App,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Table,
  type TableProps,
} from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../api/client'
import type { Correction, LeaveRequest, LeaveType } from '../api/types'
import { LEAVE_TYPE } from '../components/attendance-status'
import { formatDate, formatTime } from '../components/format'
import { PageHeader } from '../components/PageHeader'
import { DateRangeText, RequestStatusTag } from '../components/requests'

type Tab = 'leave' | 'corrections'

export function MyRequestsPage() {
  const [tab, setTab] = useState<Tab>('leave')
  const [creating, setCreating] = useState(false)
  return (
    <>
      <PageHeader
        title="My requests"
        subtitle="Leave requests and clock-out corrections sent to HR"
        extra={
          tab === 'leave' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
              New leave request
            </Button>
          )
        }
      />
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        style={{ marginBottom: 16 }}
        options={[
          { value: 'leave', label: 'Leave', icon: <SolutionOutlined /> },
          { value: 'corrections', label: 'Clock-out corrections', icon: <FieldTimeOutlined /> },
        ]}
      />
      {tab === 'leave' ? <MyLeaves /> : <MyCorrections />}
      {creating && <LeaveModal onClose={() => setCreating(false)} />}
    </>
  )
}

function useCancel(cancel: (id: number) => Promise<unknown>, key: string) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancel,
    onSuccess: () => {
      message.success('Request cancelled')
      queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: (err) => message.error(errorMessage(err)),
  })
}

const cancelColumn = <T extends { id: number; status: string }>(cancel: (id: number) => Promise<unknown>) => ({
  title: '',
  key: 'actions',
  width: 90,
  render: (_: unknown, row: T) =>
    row.status === 'PENDING' && (
      <Popconfirm title="Cancel this request?" okText="Cancel request" onConfirm={() => cancel(row.id)}>
        <Button type="link" danger size="small">
          Cancel
        </Button>
      </Popconfirm>
    ),
})

function MyLeaves() {
  const [page, setPage] = useState({ page: 1, limit: 10 })
  const leaves = useQuery({
    queryKey: ['leaves', 'me', page],
    queryFn: () => api.myLeaves(page),
    placeholderData: keepPreviousData,
  })
  const cancel = useCancel(api.cancelLeave, 'leaves')
  const columns: TableProps<LeaveRequest>['columns'] = [
    { title: 'Type', dataIndex: 'type', width: 130, render: (t: LeaveType) => LEAVE_TYPE[t] },
    { title: 'Dates', key: 'dates', render: (_, r) => <DateRangeText start={r.startDate} end={r.endDate} /> },
    { title: 'Reason', dataIndex: 'reason', ellipsis: true },
    {
      title: 'Status',
      key: 'status',
      width: 110,
      render: (_, r) => <RequestStatusTag status={r.status} note={r.reviewNote} />,
    },
    { title: 'Submitted', dataIndex: 'createdAt', width: 130, render: (d: string) => dayjs(d).format('D MMM YYYY') },
    cancelColumn<LeaveRequest>(cancel.mutateAsync),
  ]
  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Table<LeaveRequest>
        rowKey="id"
        columns={columns}
        dataSource={leaves.data?.data}
        loading={leaves.isFetching}
        scroll={{ x: 800 }}
        locale={{ emptyText: 'No leave requests yet' }}
        pagination={{
          current: page.page,
          pageSize: page.limit,
          total: leaves.data?.total ?? 0,
          onChange: (p, limit) => setPage({ page: p, limit }),
        }}
      />
    </Card>
  )
}

function MyCorrections() {
  const [page, setPage] = useState({ page: 1, limit: 10 })
  const corrections = useQuery({
    queryKey: ['corrections', 'me', page],
    queryFn: () => api.myCorrections(page),
    placeholderData: keepPreviousData,
  })
  const cancel = useCancel(api.cancelCorrection, 'corrections')
  const columns: TableProps<Correction>['columns'] = [
    { title: 'Date', dataIndex: 'attendanceDate', width: 150, render: formatDate },
    { title: 'Clock in', dataIndex: 'clockInAt', width: 90, render: formatTime },
    { title: 'Requested clock-out', dataIndex: 'requestedClockOutAt', width: 160, render: formatTime },
    { title: 'Reason', dataIndex: 'reason', ellipsis: true },
    {
      title: 'Status',
      key: 'status',
      width: 110,
      render: (_, r) => <RequestStatusTag status={r.status} note={r.reviewNote} />,
    },
    cancelColumn<Correction>(cancel.mutateAsync),
  ]
  return (
    <>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title={
          <>
            Forgot to clock out? Open the day in <Link to="/attendance">My Attendance</Link> and choose “Request
            correction”.
          </>
        }
      />
      <Card styles={{ body: { padding: 0 } }}>
        <Table<Correction>
          rowKey="id"
          columns={columns}
          dataSource={corrections.data?.data}
          loading={corrections.isFetching}
          scroll={{ x: 800 }}
          locale={{ emptyText: 'No correction requests yet' }}
          pagination={{
            current: page.page,
            pageSize: page.limit,
            total: corrections.data?.total ?? 0,
            onChange: (p, limit) => setPage({ page: p, limit }),
          }}
        />
      </Card>
    </>
  )
}

interface LeaveForm {
  type: LeaveType
  dates: [Dayjs, Dayjs]
  reason: string
}

function LeaveModal({ onClose }: { onClose: () => void }) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [form] = Form.useForm<LeaveForm>()
  const create = useMutation({
    mutationFn: ({ type, dates, reason }: LeaveForm) =>
      api.createLeave({
        type,
        startDate: dates[0].format('YYYY-MM-DD'),
        endDate: dates[1].format('YYYY-MM-DD'),
        reason: reason.trim(),
      }),
    onSuccess: () => {
      message.success('Leave request sent to HR')
      queryClient.invalidateQueries({ queryKey: ['leaves'] })
      onClose()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Modal
      open
      title="New leave request"
      okText="Send request"
      onCancel={onClose}
      onOk={() => form.submit()}
      okButtonProps={{ loading: create.isPending }}
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ type: 'ANNUAL' }}
        onFinish={(v) => create.mutate(v)}
      >
        <Form.Item name="type" label="Type" rules={[{ required: true }]}>
          <Select options={Object.entries(LEAVE_TYPE).map(([value, label]) => ({ value, label }))} />
        </Form.Item>
        <Form.Item
          name="dates"
          label="Dates"
          rules={[
            { required: true, message: 'Choose the dates' },
            {
              validator: (_, v?: [Dayjs, Dayjs]) =>
                !v || v[1].diff(v[0], 'day') < 31
                  ? Promise.resolve()
                  : Promise.reject(new Error('A request can cover at most 31 days')),
            },
          ]}
        >
          <DatePicker.RangePicker style={{ width: '100%' }} format="D MMM YYYY" />
        </Form.Item>
        <Form.Item name="reason" label="Reason" rules={[{ required: true, min: 5, max: 500 }]}>
          <Input.TextArea rows={3} showCount maxLength={500} placeholder="e.g. Family event out of town" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
