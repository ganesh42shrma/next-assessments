'use client'

import React from 'react'
import AnimatedCounter from '@/components/common/animated-counter'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { metrics } from './data'
import { motion } from 'framer-motion'

interface MetricsSectionProps {
  metricsRef: React.RefObject<HTMLElement>
  metricsIntersected: boolean
}

export function MetricsSection({ metricsRef, metricsIntersected }: MetricsSectionProps) {
  return (
    <section
      ref={metricsRef as React.RefObject<HTMLElement>}
      className="py-20"
      aria-labelledby="metrics-heading"
    >
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <motion.h2
              id="metrics-heading"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-6"
            >
              Our Metrics Tell the Story
            </motion.h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {metrics.map((metric, index) => {
              const IconComponent = metric.icon
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card className="border-border bg-card text-center transition-all duration-300 transform hover:scale-105">
                    <CardContent className="p-6">
                      <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4 bg-primary/10')}>
                        <IconComponent className={cn('w-6 h-6 text-primary')} />
                      </div>
                      <div className="text-3xl lg:text-4xl font-bold text-foreground mb-2">
                        <AnimatedCounter start={0} end={metric.value} duration={2000} suffix={metric.suffix} />
                      </div>
                      <p className="text-muted-foreground text-sm font-medium">
                        {metric.label}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

