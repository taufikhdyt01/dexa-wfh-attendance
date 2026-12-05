import { Flex, Table, Tag, Typography, type TableProps } from 'antd'
import dayjs from 'dayjs'
import type { Attendance, Paginated } from '../api/types'
import { formatDate, formatMinutes, formatTime, liveDurations } from './format'
import { PhotoPreview } from './PhotoPreview'

interface Props {
  result: Paginated<Attendance> | undefined
  loading: boolean
  showEmployee?: boolean
  onPageChange: (page: number, limit: number) => void
}

const employeeColumn: NonNullable<TableProps<Attendance>['columns']>[number] = {
  title: 'Employee',
  key: 'employee',
  render: (_, row) =>
    row.employee ? (
      <Flex vertical>
        <Typography.Text strong>{row.employee.fullName}</Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {row.employee.employeeCode} · {row.employee.department}
        </Typography.Text>
      </Flex>
    ) : (
      <Typography.Text type="secondary">Unknown employee</Typography.Text>
    ),
}

/** Read-only attendance list shared by "My attendance" and the admin attendance report. */
export function AttendanceTable({ result, loading, showEmployee, onPageChange }: Props) {
  const columns: TableProps<Attendance>['columns'] = [
    { title: 'Date', dataIndex: 'attendanceDate', render: formatDate, width: 140 },
    ...(showEmployee ? [employeeColumn] : []),
    {
      title: 'Clock in',
      key: 'clockIn',
      width: 110,
      render: (_, row) => (
        <Flex gap={6} align="center">
          {formatTime(row.clockInAt)}
          {row.isLate && <Tag color="error">Late</Tag>}
        </Flex>
      ),
    },
    {
      title: 'Clock out',
      key: 'clockOut',
      width: 110,
      render: (_, row) => {
        if (row.clockOutAt) return formatTime(row.clockOutAt)
        if (row.attendanceDate !== dayjs().format('YYYY-MM-DD')) return <Tag color="warning">No clock-out</Tag>
        return liveDurations(row).onBreak ? <Tag color="warning">On break</Tag> : <Tag color="processing">Working</Tag>
      },
    },
    {
      title: 'Break',
      key: 'break',
      width: 110,
      render: (_, row) => (row.breaks.length ? `${formatMinutes(row.breakMinutes)} (${row.breaks.length}x)` : '-'),
    },
    { title: 'Work time', dataIndex: 'workMinutes', width: 100, render: formatMinutes },
    {
      title: 'Photos',
      key: 'photos',
      width: 130,
      render: (_, row) => (
        <Flex gap={8}>
          <PhotoPreview file={row.clockInPhoto} label="In" />
          <PhotoPreview file={row.clockOutPhoto} label="Out" />
        </Flex>
      ),
    },
    { title: 'Notes', dataIndex: 'notes', ellipsis: true, render: (v: string | null) => v || '-' },
  ]

  return (
    <Table<Attendance>
      rowKey="id"
      columns={columns}
      dataSource={result?.data}
      loading={loading}
      scroll={{ x: 1000 }}
      pagination={{
        current: result?.page ?? 1,
        pageSize: result?.limit ?? 10,
        total: result?.total ?? 0,
        showSizeChanger: true,
        showTotal: (total) => `${total} ${total === 1 ? 'record' : 'records'}`,
        onChange: onPageChange,
      }}
    />
  )
}
