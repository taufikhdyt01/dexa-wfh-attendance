import { Empty, Flex, Skeleton, Typography } from 'antd'
import type { Key, ReactNode } from 'react'

interface Props<T> {
  items: T[] | undefined
  loading?: boolean
  empty: string
  rowKey: (item: T) => Key
  title: (item: T) => ReactNode
  description?: (item: T) => ReactNode
  extra?: (item: T) => ReactNode
}

/** Compact divided list: title and description on the left, an optional value or tag on the right. */
export function SimpleList<T>({ items, loading, empty, rowKey, title, description, extra }: Props<T>) {
  if (loading) return <Skeleton active />
  if (!items?.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} />
  return (
    <Flex vertical>
      {items.map((item, i) => (
        <Flex
          key={rowKey(item)}
          justify="space-between"
          align="center"
          gap={12}
          style={{ padding: '12px 0', borderTop: i ? '1px solid #f0f0f0' : undefined }}
        >
          <Flex vertical style={{ minWidth: 0 }}>
            <Typography.Text strong ellipsis>
              {title(item)}
            </Typography.Text>
            {description && (
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {description(item)}
              </Typography.Text>
            )}
          </Flex>
          {extra?.(item)}
        </Flex>
      ))}
    </Flex>
  )
}
