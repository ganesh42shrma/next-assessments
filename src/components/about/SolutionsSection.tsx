'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { solutions } from './data'
import { motion } from 'framer-motion'

interface SolutionsSectionProps {
  solutionsRef: React.RefObject<HTMLElement>
  solutionsIntersected: boolean
}

export function SolutionsSection({ solutionsRef, solutionsIntersected }: SolutionsSectionProps) {
  return (
    <section
      ref={solutionsRef as React.RefObject<HTMLElement>}
      className="py-20 bg-card/50"
      aria-labelledby="solutions-heading"
    >
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <motion.h2
              id="solutions-heading"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-6"
            >
              Unlock the Full Spectrum of AI Developer Engagement and Learning Solutions
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg text-muted-foreground max-w-3xl mx-auto"
            >
              Explore Our Comprehensive Offerings Tailored for AI Developers - From Assessments to Hackathons,
              and Corporate Training to Advocacy
            </motion.p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {solutions.map((solution, index) => {
              const IconComponent = solution.icon
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <Card className="border-border bg-card hover:border-primary/30 transition-all duration-300 transform hover:scale-105 group">
                    <CardHeader className="pb-4">
                      <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center mb-4', solution.bgColor)}>
                        <IconComponent className={cn('w-6 h-6', solution.color)} />
                      </div>
                      <CardTitle className="text-xl text-foreground group-hover:text-primary transition-colors">
                        {solution.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-muted-foreground leading-relaxed">
                        {solution.description}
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

