import { Typography } from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'

/** Ticking clock; the recorded attendance time always comes from the server. */
export function LiveClock() {
  const [now, setNow] = useState(dayjs())
  useEffect(() => {
    const id = setInterval(() => setNow(dayjs()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <div>
      <Typography.Text type="secondary">{now.format('dddd, D MMMM YYYY')}</Typography.Text>
      <div style={{ fontSize: 40, fontWeight: 600, fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>
        {now.format('HH:mm:ss')}
      </div>
    </div>
  )
}
