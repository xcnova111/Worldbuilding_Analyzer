interface PageHeaderProps {
  title: string
  action?: React.ReactNode
}

export default function PageHeader({ title, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      {action && <div>{action}</div>}
    </div>
  )
}
