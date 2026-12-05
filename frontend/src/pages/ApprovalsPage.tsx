import { CheckOutlined, CloseOutlined, FieldTimeOutlined, SolutionOutlined } from '@ant-design/icons'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Badge, Button, Card, Flex, Segmented, Select, Table, Typography, type TableProps } from 'antd'
import { useState, type ReactNode } from 'react'
import { api, errorMessage } from '../api/client'
import type {
  Correction,
  EmployeeSummary,
  LeaveRequest,
  LeaveType,
  Paginated,
  RequestFilter,
  RequestStatus,
} from '../api/types'
import { LEAVE_TYPE, STATUS_OPTIONS } from '../components/attendance-status'
import { formatDate, formatTime } from '../components/format'
import { PageHeader } from '../components/PageHeader'
import { DateRangeText, RequestStatusTag, ReviewModal } from '../components/requests'

type Tab = 'leave' | 'corrections'

/** Admin HRD inbox for leave requests and clock-out corrections. */
export function ApprovalsPage() {
  const [tab, setTab] = useState<Tab>('leave')
  const [status, setStatus] = useState<RequestStatus | undefined>('PENDING')
  const dashboard = useQuery({ queryKey: ['dashboard', 'admin'], queryFn: api.adminDashboard })

  return (
    <>
      <PageHeader
        title="Approvals"
        subtitle="Review leave requests and clock-out corrections from employees"
        extra={
          <Select
            allowClear
            placeholder="All statuses"
            style={{ width: 160 }}
            value={status}
            onChange={setStatus}
            options={STATUS_OPTIONS}
          />
        }
      />
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        style={{ marginBottom: 16 }}
        options={[
          {
            value: 'leave',
            label: <TabLabel text="Leave" count={dashboard.data?.pendingLeaves} />,
            icon: <SolutionOutlined />,
          },
          {
            value: 'corrections',
            label: <TabLabel text="Clock-out corrections" count={dashboard.data?.pendingCorrections} />,
            icon: <FieldTimeOutlined />,
          },
        ]}
      />
      {tab === 'leave' ? <LeaveApprovals status={status} /> : <CorrectionApprovals status={status} />}
    </>
  )
}

function TabLabel({ text, count }: { text: string; count?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      {text}
      <Badge count={count} size="small" />
    </span>
  )
}

const employeeColumn = {
  title: 'Employee',
  key: 'employee',
  render: (_: unknown, row: { employee?: EmployeeSummary | null }) => (
    <Flex vertical>
      <Typography.Text strong>{row.employee?.fullName ?? 'Unknown employee'}</Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {row.employee?.employeeCode}
      </Typography.Text>
    </Flex>
  ),
}

function decisionColumn<T extends { id: number; status: RequestStatus; reviewNote: string | null }>(
  open: (target: { id: number; status: 'APPROVED' | 'REJECTED'; title: string }) => void,
  title: (row: T) => string,
) {
  return {
    title: 'Status',
    key: 'decision',
    width: 190,
    render: (_: unknown, row: T) =>
      row.status === 'PENDING' ? (
        <Flex gap={8}>
          <Button
            size="small"
            type="primary"
            icon={<CheckOutlined />}
            onClick={() => open({ id: row.id, status: 'APPROVED', title: `Approve ${title(row)}` })}
          >
            Approve
          </Button>
          <Button
            size="small"
            danger
            icon={<CloseOutlined />}
            onClick={() => open({ id: row.id, status: 'REJECTED', title: `Reject ${title(row)}` })}
          >
            Reject
          </Button>
        </Flex>
      ) : (
        <RequestStatusTag status={row.status} note={row.reviewNote} />
      ),
  }
}

/** Paginated, filtered request table shared by both tabs. */
function RequestTable<T extends { id: number }>({
  queryKey,
  load,
  columns,
  status,
  modal,
}: {
  queryKey: string
  load: (filter: RequestFilter) => Promise<Paginated<T>>
  columns: TableProps<T>['columns']
  status?: RequestStatus
  modal: ReactNode
}) {
  const [page, setPage] = useState({ page: 1, limit: 10 })
  const filter = { ...page, status }
  const result = useQuery({
    queryKey: [queryKey, 'all', filter],
    queryFn: () => load(filter),
    placeholderData: keepPreviousData,
  })
  return (
    <Card styles={{ body: { padding: 0 } }}>
      <Table<T>
        rowKey="id"
        columns={columns}
        dataSource={result.data?.data}
        loading={result.isFetching}
        scroll={{ x: 900 }}
        locale={{ emptyText: status === 'PENDING' ? 'Nothing waiting for review' : 'No requests' }}
        pagination={{
          current: page.page,
          pageSize: page.limit,
          total: result.data?.total ?? 0,
          onChange: (p, limit) => setPage({ page: p, limit }),
        }}
      />
      {modal}
    </Card>
  )
}

function LeaveApprovals({ status }: { status?: RequestStatus }) {
  const review = useReview(api.reviewLeave, 'leaves')
  const columns: TableProps<LeaveRequest>['columns'] = [
    employeeColumn,
    { title: 'Type', dataIndex: 'type', width: 120, render: (t: LeaveType) => LEAVE_TYPE[t] },
    { title: 'Dates', key: 'dates', render: (_, r) => <DateRangeText start={r.startDate} end={r.endDate} /> },
    { title: 'Reason', dataIndex: 'reason', ellipsis: true },
    decisionColumn<LeaveRequest>(
      review.open,
      (r) => `${LEAVE_TYPE[r.type].toLowerCase()} for ${r.employee?.fullName ?? 'employee'}`,
    ),
  ]
  return <RequestTable queryKey="leaves" load={api.allLeaves} columns={columns} status={status} modal={review.modal} />
}

function CorrectionApprovals({ status }: { status?: RequestStatus }) {
  const review = useReview(api.reviewCorrection, 'corrections')
  const columns: TableProps<Correction>['columns'] = [
    employeeColumn,
    { title: 'Date', dataIndex: 'attendanceDate', width: 140, render: formatDate },
    { title: 'Clock in', dataIndex: 'clockInAt', width: 90, render: formatTime },
    { title: 'Requested clock-out', dataIndex: 'requestedClockOutAt', width: 150, render: formatTime },
    { title: 'Reason', dataIndex: 'reason', ellipsis: true },
    decisionColumn<Correction>(review.open, (r) => `clock-out for ${r.employee?.fullName ?? 'employee'}`),
  ]
  return (
    <RequestTable
      queryKey="corrections"
      load={api.allCorrections}
      columns={columns}
      status={status}
      modal={review.modal}
    />
  )
}

type Decision = 'APPROVED' | 'REJECTED'

/** Approve or reject with an optional note for the employee. */
function useReview(review: (id: number, status: Decision, note?: string) => Promise<unknown>, invalidate: string) {
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [target, setTarget] = useState<{ id: number; status: Decision; title: string } | null>(null)
  const mutation = useMutation({
    mutationFn: (note: string) => review(target!.id, target!.status, note.trim() || undefined),
    onSuccess: () => {
      message.success(target!.status === 'APPROVED' ? 'Request approved' : 'Request rejected')
      queryClient.invalidateQueries({ queryKey: [invalidate] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      setTarget(null)
    },
    onError: (err) => message.error(errorMessage(err)),
  })

  const modal = target && (
    <ReviewModal
      title={target.title}
      approving={target.status === 'APPROVED'}
      loading={mutation.isPending}
      onSubmit={(note) => mutation.mutate(note)}
      onClose={() => setTarget(null)}
    />
  )
  return { open: setTarget, modal }
}
