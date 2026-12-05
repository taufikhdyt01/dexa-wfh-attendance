import { CalendarOutlined, DownloadOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { App, Button, Card, Empty, Flex, Segmented, Select, Tooltip } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import { api, errorMessage } from '../api/client'
import { useCalendarContext, useMonthAttendance } from '../api/queries'
import type { DateRange, Employee } from '../api/types'
import { AttendanceCalendar } from '../components/AttendanceCalendar'
import { AttendanceTable } from '../components/AttendanceTable'
import { summarizeMonth } from '../components/attendance-status'
import { DateRangeFilter } from '../components/DateRangeFilter'
import { MonthSummaryCard } from '../components/MonthSummaryCard'
import { PageHeader } from '../components/PageHeader'
import { useT } from '../i18n/preferences'

/** Attendance of all employees for admin HRD (view only): list with export, or one employee's calendar. */
export function AttendanceReportPage() {
  const t = useT()
  const { message } = App.useApp()
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [employee, setEmployee] = useState<Employee>()
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [range, setRange] = useState<DateRange>({})
  const [paging, setPaging] = useState({ page: 1, limit: 10 })
  const params = { ...paging, ...range, employeeId: employee?.id }

  const attendance = useQuery({
    queryKey: ['attendance', 'all', params],
    queryFn: () => api.allAttendance(params),
    placeholderData: keepPreviousData,
    enabled: view === 'list',
  })
  const employees = useQuery({
    queryKey: ['employees', 'options', employeeSearch],
    queryFn: () => api.employees({ page: 1, limit: 20, search: employeeSearch || undefined }),
    placeholderData: keepPreviousData,
  })
  const exportCsv = useMutation({
    mutationFn: () => api.exportAttendance({ ...range, employeeId: employee?.id }),
    onError: (err) => message.error(errorMessage(err)),
  })

  const resetPage = () => setPaging((p) => ({ ...p, page: 1 }))

  return (
    <>
      <PageHeader
        title={t.report.title}
        subtitle={t.report.subtitle}
        extra={
          <Segmented<'list' | 'calendar'>
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: t.common.list, icon: <UnorderedListOutlined /> },
              { value: 'calendar', label: t.report.employeeCalendar, icon: <CalendarOutlined /> },
            ]}
          />
        }
      />
      <Card styles={{ body: { padding: 0 } }}>
        <Flex gap={12} wrap justify="space-between" style={{ padding: 16 }}>
          <Flex gap={12} wrap>
            <Select
              showSearch={{ filterOption: false, onSearch: setEmployeeSearch }}
              allowClear
              placeholder={view === 'calendar' ? t.report.chooseEmployee : t.report.allEmployees}
              style={{ width: 260 }}
              value={employee?.id}
              loading={employees.isFetching}
              options={employees.data?.data.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
              onChange={(id) => {
                setEmployee(employees.data?.data.find((e) => e.id === id))
                resetPage()
              }}
              onClear={() => setEmployeeSearch('')}
            />
            {view === 'list' && (
              <DateRangeFilter
                value={range}
                onChange={(r) => {
                  setRange(r)
                  resetPage()
                }}
              />
            )}
          </Flex>
          {view === 'list' && (
            <Tooltip title={t.report.exportHint}>
              <Button icon={<DownloadOutlined />} loading={exportCsv.isPending} onClick={() => exportCsv.mutate()}>
                {t.report.export}
              </Button>
            </Tooltip>
          )}
        </Flex>
        {view === 'list' ? (
          <AttendanceTable
            showEmployee
            result={attendance.data}
            loading={attendance.isFetching}
            onPageChange={(page, limit) => setPaging({ page, limit })}
          />
        ) : employee ? (
          <EmployeeCalendar employee={employee} />
        ) : (
          <Empty style={{ padding: 48 }} description={t.report.pickEmployee} />
        )}
      </Card>
    </>
  )
}

function EmployeeCalendar({ employee }: { employee: Employee }) {
  const [month, setMonth] = useState(dayjs())
  const records = useMonthAttendance(month, employee.id)
  const { ctx, loading } = useCalendarContext(month, employee.createdAt, employee.id)
  return (
    <Flex vertical gap={16} style={{ padding: '0 16px 16px' }}>
      <MonthSummaryCard
        title={`${employee.fullName} · ${month.format('MMMM YYYY')}`}
        summary={summarizeMonth(month, records.data ?? [], ctx)}
        loading={records.isPending || loading}
      />
      <AttendanceCalendar
        month={month}
        onMonthChange={setMonth}
        records={records.data}
        ctx={ctx}
        loading={records.isFetching || loading}
      />
    </Flex>
  )
}
