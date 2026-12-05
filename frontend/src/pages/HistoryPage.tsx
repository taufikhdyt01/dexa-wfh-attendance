import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Card } from 'antd'
import { useState } from 'react'
import { api } from '../api/client'
import { AttendanceTable } from '../components/AttendanceTable'
import { DateRangeFilter, type DateRange } from '../components/DateRangeFilter'
import { PageHeader } from '../components/PageHeader'

export function HistoryPage() {
  const [range, setRange] = useState<DateRange>({})
  const [paging, setPaging] = useState({ page: 1, limit: 10 })
  const params = { ...paging, ...range }
  const history = useQuery({
    queryKey: ['attendance', 'me', params],
    queryFn: () => api.myAttendance(params),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader
        title="Attendance history"
        subtitle="Your check-in and check-out records"
        extra={
          <DateRangeFilter
            value={range}
            onChange={(r) => {
              setRange(r)
              setPaging((p) => ({ ...p, page: 1 }))
            }}
          />
        }
      />
      <Card styles={{ body: { padding: 0 } }}>
        <AttendanceTable
          result={history.data}
          loading={history.isFetching}
          onPageChange={(page, limit) => setPaging({ page, limit })}
        />
      </Card>
    </>
  )
}
