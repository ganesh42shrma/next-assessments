import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area, ScatterChart, Scatter } from 'recharts'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { useState } from 'react'
import { CREAM, CREAM_DARK, GRAY_TEXT } from './hr-charts/config'
import { useHRChartsData } from './hr-charts/useHRChartsData'

interface HRChartsProps {
  stats: {
    totalSubmissions: number
    averageScore: number
    maxScore: number
    minScore: number
    submittedCount: number
  }
  submissions: Array<{
    _id: string
    totalScore: number
    maxTotalScore: number
    submittedAt?: string
    user: {
      name: string
      email: string
    }
    assignment: {
      title: string
      duration: number
    }
  }>
}

interface ChartItem {
  id: string
  type: 'score-distribution' | 'status' | 'assignment-performance' | 'monthly-trends' | 'score-vs-time'
  title: string
  component: React.ReactNode
  size: 'small' | 'medium' | 'large' | 'wide' | 'tall'
}

interface SortableChartItemProps {
  item: ChartItem
}

function SortableChartItem({ item }: SortableChartItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  // Get grid classes based on size for bento layout
  const getGridClasses = (size: string) => {
    switch (size) {
      case 'small':
        return 'col-span-1 sm:col-span-1 lg:col-span-1 row-span-2 sm:row-span-2 lg:row-span-2'
      case 'medium':
        return 'col-span-1 sm:col-span-1 lg:col-span-1 row-span-3 sm:row-span-3 lg:row-span-3'
      case 'large':
        return 'col-span-1 sm:col-span-2 lg:col-span-2 row-span-4 sm:row-span-4 lg:row-span-4'
      case 'wide':
        return 'col-span-1 sm:col-span-2 lg:col-span-2 row-span-2 sm:row-span-2 lg:row-span-2'
      case 'tall':
        return 'col-span-1 sm:col-span-1 lg:col-span-1 row-span-4 sm:row-span-4 lg:row-span-4'
      default:
        return 'col-span-1 sm:col-span-1 lg:col-span-1 row-span-2 sm:row-span-2 lg:row-span-2'
    }
  }

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={`relative group ${getGridClasses(item.size)}`}
    >
      <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          {...attributes}
          {...listeners}
          className="p-1 rounded-md bg-card/80 hover:bg-card shadow-sm border border-border text-muted-foreground cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      </div>
      {item.component}
    </div>
  )
}

export default function HRCharts({ stats, submissions }: HRChartsProps) {
  // Chart order state
  const [chartOrder, setChartOrder] = useState([
    'score-distribution',
    'status', 
    'assignment-performance',
    'monthly-trends',
    'score-vs-time'
  ])

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Handle drag end
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event

    if (active.id !== over?.id) {
      setChartOrder((items) => {
        const oldIndex = items.indexOf(active.id as string)
        const newIndex = items.indexOf(over?.id as string)

        return arrayMove(items, oldIndex, newIndex)
      })
    }
  }

  const { scoreData, statusData, assignmentData, monthlyData, scoreVsTimeData, tooltipStyle } = useHRChartsData({ stats, submissions })

  // Create individual chart components
  const createScoreDistributionChart = () => (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Score Distribution</CardTitle>
      </CardHeader>
      <CardContent className="pt-2 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={scoreData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CREAM_DARK as any} />
            <XAxis
              dataKey="range"
              stroke={GRAY_TEXT}
              fontSize={11}
              tick={{ fill: GRAY_TEXT }}
            />
            <YAxis
              stroke={GRAY_TEXT}
              fontSize={11}
              tick={{ fill: GRAY_TEXT }}
            />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  const createStatusChart = () => (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Status</CardTitle>
      </CardHeader>
      <CardContent className="pt-2 flex-1 flex flex-col">
        <div className="flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ percent, cx, cy }) => (
                  // custom label for better contrast
                  <text x={cx} y={cy} dy={4} textAnchor="middle" fill={GRAY_TEXT as any} style={{ fontSize: 12 }}>
                    {`${(Number(percent ?? 0) * 100).toFixed(0)}%`}
                  </text>
                )}
                outerRadius={70}
                fill="var(--muted)"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color as any} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex justify-center gap-4 text-xs">
          {statusData.map((item, index) => (
            <div key={index} className="flex items-center gap-1">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: item.color as any }}
              />
              <span className="text-muted-foreground">{item.name}: {item.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )

  const createAssignmentPerformanceChart = () => (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Assignment Performance</CardTitle>
      </CardHeader>
      <CardContent className="pt-2 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={assignmentData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CREAM_DARK as any} />
            <XAxis
              dataKey="assignment"
              stroke={GRAY_TEXT}
              fontSize={10}
              tick={{ fill: GRAY_TEXT }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis
              stroke={GRAY_TEXT}
              fontSize={11}
              tick={{ fill: GRAY_TEXT }}
            />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="submissions" fill="var(--primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  const createMonthlyTrendsChart = () => (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Monthly Trends</CardTitle>
      </CardHeader>
      <CardContent className="pt-2 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={monthlyData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CREAM_DARK as any} />
            <XAxis
              dataKey="month"
              stroke={GRAY_TEXT}
              fontSize={11}
              tick={{ fill: GRAY_TEXT }}
            />
            <YAxis
              stroke={GRAY_TEXT}
              fontSize={11}
              tick={{ fill: GRAY_TEXT }}
            />
            <Tooltip contentStyle={tooltipStyle} />
            <Line 
              type="monotone" 
              dataKey="submissions" 
              stroke="var(--primary)" 
              strokeWidth={2}
              dot={{ fill: 'var(--primary)', strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  const createScoreVsTimeChart = () => (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Score vs Submission Time</CardTitle>
      </CardHeader>
      <CardContent className="pt-2 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart data={scoreVsTimeData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CREAM_DARK as any} />
            <XAxis
              type="number"
              dataKey="date"
              stroke={GRAY_TEXT}
              fontSize={11}
              tick={{ fill: GRAY_TEXT }}
              tickFormatter={(value) => new Date(value).toLocaleDateString()}
            />
            <YAxis
              type="number"
              dataKey="percentage"
              stroke={GRAY_TEXT}
              fontSize={11}
              tick={{ fill: GRAY_TEXT }}
              domain={[0, 100]}
            />
            <Tooltip 
              contentStyle={tooltipStyle}
              formatter={(value, name) => [
                name === 'percentage' ? `${value}%` : value,
                name === 'percentage' ? 'Score' : name
              ]}
              labelFormatter={(value) => `Date: ${new Date(value).toLocaleDateString()}`}
            />
            <Scatter dataKey="percentage" fill="var(--primary)" />
          </ScatterChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  // Create chart items array with different sizes for bento layout
  const chartItems: ChartItem[] = [
    {
      id: 'score-distribution',
      type: 'score-distribution',
      title: 'Score Distribution',
      size: 'wide',
      component: createScoreDistributionChart()
    },
    {
      id: 'status',
      type: 'status',
      title: 'Status',
      size: 'large',
      component: createStatusChart()
    },
    {
      id: 'assignment-performance',
      type: 'assignment-performance',
      title: 'Assignment Performance',
      size: 'medium',
      component: createAssignmentPerformanceChart()
    },
    {
      id: 'monthly-trends',
      type: 'monthly-trends',
      title: 'Monthly Trends',
      size: 'medium',
      component: createMonthlyTrendsChart()
    },
    {
      id: 'score-vs-time',
      type: 'score-vs-time',
      title: 'Score vs Submission Time',
      size: 'small',
      component: createScoreVsTimeChart()
    }
  ]

  // Get ordered chart items
  const orderedChartItems = chartOrder.map(id => 
    chartItems.find(item => item.id === id)
  ).filter(Boolean) as ChartItem[]

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={chartOrder}
        strategy={verticalListSortingStrategy}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 grid-rows-6 gap-4 auto-rows-fr min-h-[800px]">
          {orderedChartItems.map((item) => (
            <SortableChartItem key={item.id} item={item} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
