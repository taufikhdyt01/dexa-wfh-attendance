import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Card, Flex, Select } from 'antd'
import { useState } from 'react'
import { api } from '../api/client'
import { AttendanceTable } from '../components/AttendanceTable'
import { DateRangeFilter, type DateRange } from '../components/DateRangeFilter'
import { PageHeader } from '../components/PageHeader'

/** View-only monitoring of attendance submitted by all employees. */
export function MonitoringPage() {
  const [range, setRange] = useState<DateRange>({})
  const [employeeId, setEmployeeId] = useState<number>()
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [paging, setPaging] = useState({ page: 1, limit: 10 })
  const params = { ...paging, ...range, employeeId }

  const attendance = useQuery({
    queryKey: ['attendance', 'all', params],
    queryFn: () => api.allAttendance(params),
    placeholderData: keepPreviousData,
  })
  const employees = useQuery({
    queryKey: ['employees', 'options', employeeSearch],
    queryFn: () => api.employees({ page: 1, limit: 20, search: employeeSearch || undefined }),
    placeholderData: keepPreviousData,
  })

  const resetPage = () => setPaging((p) => ({ ...p, page: 1 }))

  return (
    <>
      <PageHeader
        title="Attendance monitoring"
        subtitle="Check-ins submitted by employees (view only)"
        extra={
          <Flex gap={12} wrap>
            <Select
              showSearch={{ filterOption: false, onSearch: setEmployeeSearch }}
              allowClear
              placeholder="All employees"
              style={{ width: 240 }}
              value={employeeId}
              loading={employees.isFetching}
              options={employees.data?.data.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
              onChange={(id) => {
                setEmployeeId(id)
                resetPage()
              }}
              onClear={() => setEmployeeSearch('')}
            />
            <DateRangeFilter
              value={range}
              onChange={(r) => {
                setRange(r)
                resetPage()
              }}
            />
          </Flex>
        }
      />
      <Card styles={{ body: { padding: 0 } }}>
        <AttendanceTable
          showEmployee
          result={attendance.data}
          loading={attendance.isFetching}
          onPageChange={(page, limit) => setPaging({ page, limit })}
        />
      </Card>
    </>
  )
}
