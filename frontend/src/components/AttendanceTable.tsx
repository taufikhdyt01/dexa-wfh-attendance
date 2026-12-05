import { Flex, Table, Tag, Typography, type TableProps } from 'antd'
import type { Attendance, Paginated } from '../api/types'
import { formatDate, formatDuration, formatTime } from './format'
import { PhotoPreview } from './PhotoPreview'

interface Props {
  result: Paginated<Attendance> | undefined
  loading: boolean
  showEmployee?: boolean
  onPageChange: (page: number, limit: number) => void
}

/** Read-only attendance list shared by the employee history and the admin monitoring pages. */
export function AttendanceTable({ result, loading, showEmployee, onPageChange }: Props) {
  const columns: TableProps<Attendance>['columns'] = [
    { title: 'Date', dataIndex: 'attendanceDate', render: formatDate, width: 150 },
    ...(showEmployee
      ? [
          {
            title: 'Employee',
            key: 'employee',
            render: (_: unknown, row: Attendance) =>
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
          },
        ]
      : []),
    { title: 'Check-in', dataIndex: 'checkInAt', render: formatTime, width: 100 },
    {
      title: 'Check-out',
      dataIndex: 'checkOutAt',
      width: 110,
      render: (value: string | null) => (value ? formatTime(value) : <Tag color="processing">Working</Tag>),
    },
    {
      title: 'Duration',
      key: 'duration',
      width: 100,
      render: (_, row) => formatDuration(row.checkInAt, row.checkOutAt),
    },
    {
      title: 'Photos',
      key: 'photos',
      width: 140,
      render: (_, row) => (
        <Flex gap={8}>
          <PhotoPreview file={row.checkInPhoto} label="In" />
          <PhotoPreview file={row.checkOutPhoto} label="Out" />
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
      scroll={{ x: 900 }}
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
