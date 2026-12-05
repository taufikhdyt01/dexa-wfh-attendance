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
import { formatDate, formatTime } from '../components/format'
import { PageHeader } from '../components/PageHeader'
import { DateRangeText, RequestStatusTag } from '../components/requests'
import type { Dictionary } from '../i18n/en'
import { useT } from '../i18n/preferences'

type Tab = 'leave' | 'corrections'

export function MyRequestsPage() {
  const t = useT()
  const [tab, setTab] = useState<Tab>('leave')
  const [creating, setCreating] = useState(false)
  return (
    <>
      <PageHeader
        title={t.requests.title}
        subtitle={t.requests.subtitle}
        extra={
          tab === 'leave' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
              {t.requests.newLeave}
            </Button>
          )
        }
      />
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        style={{ marginBottom: 16 }}
        options={[
          { value: 'leave', label: t.requests.leave, icon: <SolutionOutlined /> },
          { value: 'corrections', label: t.requests.corrections, icon: <FieldTimeOutlined /> },
        ]}
      />
      {tab === 'leave' ? <MyLeaves /> : <MyCorrections />}
      {creating && <LeaveModal onClose={() => setCreating(false)} />}
    </>
  )
}

function useCancel(cancel: (id: number) => Promise<unknown>, key: string) {
  const t = useT()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancel,
    onSuccess: () => {
      message.success(t.requests.cancelled)
      queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: (err) => message.error(errorMessage(err)),
  })
}

const statusColumn = <T extends Pick<LeaveRequest, 'status' | 'reviewNote'>>(t: Dictionary) => ({
  title: t.common.status,
  key: 'status',
  width: 120,
  render: (_: unknown, r: T) => <RequestStatusTag status={r.status} note={r.reviewNote} />,
})

const cancelColumn = <T extends { id: number; status: string }>(
  t: Dictionary,
  cancel: (id: number) => Promise<unknown>,
) => ({
  title: '',
  key: 'actions',
  width: 100,
  render: (_: unknown, row: T) =>
    row.status === 'PENDING' && (
      <Popconfirm
        title={t.requests.cancelConfirm}
        okText={t.requests.cancelRequest}
        cancelText={t.common.cancel}
        onConfirm={() => cancel(row.id)}
      >
        <Button type="link" danger size="small">
          {t.common.cancel}
        </Button>
      </Popconfirm>
    ),
})

function MyLeaves() {
  const t = useT()
  const [page, setPage] = useState({ page: 1, limit: 10 })
  const leaves = useQuery({
    queryKey: ['leaves', 'me', page],
    queryFn: () => api.myLeaves(page),
    placeholderData: keepPreviousData,
  })
  const cancel = useCancel(api.cancelLeave, 'leaves')
  const columns: TableProps<LeaveRequest>['columns'] = [
    { title: t.common.type, dataIndex: 'type', width: 130, render: (type: LeaveType) => t.leaveType[type] },
    { title: t.common.dates, key: 'dates', render: (_, r) => <DateRangeText start={r.startDate} end={r.endDate} /> },
    { title: t.common.reason, responsive: ['md'], dataIndex: 'reason', ellipsis: true },
    statusColumn<LeaveRequest>(t),
    {
      title: t.requests.submitted,
      responsive: ['md'],
      dataIndex: 'createdAt',
      width: 130,
      render: (d: string) => dayjs(d).format('D MMM YYYY'),
    },
    cancelColumn<LeaveRequest>(t, cancel.mutateAsync),
  ]
  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Table<LeaveRequest>
        rowKey="id"
        columns={columns}
        dataSource={leaves.data?.data}
        loading={leaves.isFetching}
        scroll={{ x: 800 }}
        locale={{ emptyText: t.requests.noLeave }}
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
  const t = useT()
  const [page, setPage] = useState({ page: 1, limit: 10 })
  const corrections = useQuery({
    queryKey: ['corrections', 'me', page],
    queryFn: () => api.myCorrections(page),
    placeholderData: keepPreviousData,
  })
  const cancel = useCancel(api.cancelCorrection, 'corrections')
  const columns: TableProps<Correction>['columns'] = [
    { title: t.common.date, dataIndex: 'attendanceDate', width: 150, render: formatDate },
    { title: t.common.clockIn, dataIndex: 'clockInAt', width: 90, render: formatTime },
    { title: t.requests.requestedClockOut, dataIndex: 'requestedClockOutAt', width: 170, render: formatTime },
    { title: t.common.reason, responsive: ['md'], dataIndex: 'reason', ellipsis: true },
    statusColumn<Correction>(t),
    cancelColumn<Correction>(t, cancel.mutateAsync),
  ]
  return (
    <>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title={
          <>
            {t.requests.forgotHint} <Link to="/attendance">{t.nav.myAttendance}</Link> {t.requests.forgotHintEnd}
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
          locale={{ emptyText: t.requests.noCorrections }}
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
  const t = useT()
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
      message.success(t.requests.leaveSent)
      queryClient.invalidateQueries({ queryKey: ['leaves'] })
      onClose()
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  return (
    <Modal
      open
      title={t.requests.newLeave}
      okText={t.common.sendRequest}
      cancelText={t.common.cancel}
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
        <Form.Item name="type" label={t.common.type} rules={[{ required: true }]}>
          <Select
            options={(Object.keys(t.leaveType) as LeaveType[]).map((value) => ({
              value,
              label: t.leaveType[value],
            }))}
          />
        </Form.Item>
        <Form.Item
          name="dates"
          label={t.common.dates}
          rules={[
            { required: true, message: t.requests.chooseDates },
            {
              validator: (_, v?: [Dayjs, Dayjs]) =>
                !v || v[1].diff(v[0], 'day') < 31 ? Promise.resolve() : Promise.reject(new Error(t.requests.maxDays)),
            },
          ]}
        >
          <DatePicker.RangePicker style={{ width: '100%' }} format="D MMM YYYY" />
        </Form.Item>
        <Form.Item name="reason" label={t.common.reason} rules={[{ required: true, min: 5, max: 500 }]}>
          <Input.TextArea rows={3} showCount maxLength={500} placeholder={t.requests.leavePlaceholder} />
        </Form.Item>
      </Form>
    </Modal>
  )
}
