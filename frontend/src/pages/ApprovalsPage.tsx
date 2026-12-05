import { CheckOutlined, CloseOutlined, FieldTimeOutlined, SolutionOutlined } from '@ant-design/icons'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App, Badge, Button, Card, Flex, Grid, Segmented, Select, Table, Typography, type TableProps } from 'antd'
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
import { formatDate, formatTime } from '../components/format'
import { PageHeader } from '../components/PageHeader'
import { DateRangeText, RequestStatusTag, ReviewModal } from '../components/requests'
import type { Dictionary } from '../i18n/en'
import { useT } from '../i18n/preferences'

type Tab = 'leave' | 'corrections'
type Decision = 'APPROVED' | 'REJECTED'
type ReviewTarget = { id: number; status: Decision; title: string }

/** Admin HRD inbox for leave requests and clock-out corrections. */
export function ApprovalsPage() {
  const t = useT()
  const [tab, setTab] = useState<Tab>('leave')
  const [status, setStatus] = useState<RequestStatus | undefined>('PENDING')
  const dashboard = useQuery({ queryKey: ['dashboard', 'admin'], queryFn: api.adminDashboard })
  const statusOptions = (Object.keys(t.requestStatus) as RequestStatus[]).map((value) => ({
    value,
    label: t.requestStatus[value],
  }))

  return (
    <>
      <PageHeader
        title={t.approvals.title}
        subtitle={t.approvals.subtitle}
        extra={
          <Select
            allowClear
            placeholder={t.approvals.allStatuses}
            style={{ width: 160 }}
            value={status}
            onChange={setStatus}
            options={statusOptions}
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
            label: <TabLabel text={t.requests.leave} count={dashboard.data?.pendingLeaves} />,
            icon: <SolutionOutlined />,
          },
          {
            value: 'corrections',
            label: <TabLabel text={t.requests.corrections} count={dashboard.data?.pendingCorrections} />,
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

const employeeColumn = (t: Dictionary) => ({
  title: t.common.employee,
  key: 'employee',
  render: (_: unknown, row: { employee?: EmployeeSummary | null }) => (
    <Flex vertical>
      <Typography.Text strong>{row.employee?.fullName ?? t.common.unknownEmployee}</Typography.Text>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {row.employee?.employeeCode}
      </Typography.Text>
    </Flex>
  ),
})

function decisionColumn<T extends { id: number; status: RequestStatus; reviewNote: string | null }>(
  t: Dictionary,
  open: (target: ReviewTarget) => void,
  describe: (row: T) => string,
  compact: boolean,
) {
  return {
    title: t.common.status,
    key: 'decision',
    // Pinned so the actions stay visible when the table scrolls sideways on a phone.
    fixed: 'right' as const,
    width: compact ? 104 : 220,
    render: (_: unknown, row: T) =>
      row.status === 'PENDING' ? (
        <Flex gap={8}>
          <Button
            size="small"
            type="primary"
            icon={<CheckOutlined />}
            aria-label={t.common.approve}
            onClick={() => open({ id: row.id, status: 'APPROVED', title: t.approvals.approveTitle(describe(row)) })}
          >
            {!compact && t.common.approve}
          </Button>
          <Button
            size="small"
            danger
            icon={<CloseOutlined />}
            aria-label={t.common.reject}
            onClick={() => open({ id: row.id, status: 'REJECTED', title: t.approvals.rejectTitle(describe(row)) })}
          >
            {!compact && t.common.reject}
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
  const t = useT()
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
        locale={{ emptyText: status === 'PENDING' ? t.approvals.nothingPending : t.approvals.noRequests }}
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
  const t = useT()
  const compact = !Grid.useBreakpoint().md
  const review = useReview(api.reviewLeave, 'leaves')
  const name = (r: LeaveRequest) => r.employee?.fullName ?? t.common.employee
  const columns: TableProps<LeaveRequest>['columns'] = [
    employeeColumn(t),
    { title: t.common.type, dataIndex: 'type', width: 120, render: (type: LeaveType) => t.leaveType[type] },
    { title: t.common.dates, key: 'dates', render: (_, r) => <DateRangeText start={r.startDate} end={r.endDate} /> },
    { title: t.common.reason, responsive: ['md'], dataIndex: 'reason', ellipsis: true },
    decisionColumn<LeaveRequest>(t, review.open, (r) => t.approvals.leaveFor(t.leaveType[r.type], name(r)), compact),
  ]
  return <RequestTable queryKey="leaves" load={api.allLeaves} columns={columns} status={status} modal={review.modal} />
}

function CorrectionApprovals({ status }: { status?: RequestStatus }) {
  const t = useT()
  const compact = !Grid.useBreakpoint().md
  const review = useReview(api.reviewCorrection, 'corrections')
  const columns: TableProps<Correction>['columns'] = [
    employeeColumn(t),
    { title: t.common.date, dataIndex: 'attendanceDate', width: 140, render: formatDate },
    { title: t.common.clockIn, dataIndex: 'clockInAt', width: 90, render: formatTime },
    { title: t.requests.requestedClockOut, dataIndex: 'requestedClockOutAt', width: 160, render: formatTime },
    { title: t.common.reason, responsive: ['md'], dataIndex: 'reason', ellipsis: true },
    decisionColumn<Correction>(
      t,
      review.open,
      (r) => t.approvals.clockOutFor(r.employee?.fullName ?? t.common.employee),
      compact,
    ),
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

/** Approve or reject with an optional note for the employee. */
function useReview(review: (id: number, status: Decision, note?: string) => Promise<unknown>, invalidate: string) {
  const t = useT()
  const { message } = App.useApp()
  const queryClient = useQueryClient()
  const [target, setTarget] = useState<ReviewTarget | null>(null)
  const mutation = useMutation({
    mutationFn: (note: string) => review(target!.id, target!.status, note.trim() || undefined),
    onSuccess: () => {
      message.success(target!.status === 'APPROVED' ? t.approvals.approved : t.approvals.rejected)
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
