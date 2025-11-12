'use client'

import { ArrowRight, Trophy, Target, Brain, BookOpen, BarChart3, Users } from 'lucide-react'
import Link from 'next/link'
import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { motion } from 'framer-motion'

export function DevelopersSection() {
  const developerFeatures = [
    { title: 'Hackathons', icon: Trophy, color: 'text-primary', bg: 'bg-primary/10', desc: 'Compete in cutting-edge AI challenges, win prizes, and showcase your skills to top tech companies.' },
    { title: 'Assessments', icon: Target, color: 'text-primary', bg: 'bg-primary/10', desc: 'Test your AI skills with comprehensive assessments and get certified in various technologies.' },
    { title: 'Practice', icon: Brain, color: 'text-primary', bg: 'bg-primary/10', desc: 'Sharpen your skills with hands-on practice problems and real-world datasets.' },
    { title: 'Courses', icon: BookOpen, color: 'text-primary', bg: 'bg-primary/10', desc: 'Learn from industry experts with structured courses designed for AI professionals.' },
    { title: 'Datasets', icon: BarChart3, color: 'text-primary', bg: 'bg-primary/10', desc: 'Access curated datasets for machine learning projects and research.' },
    { title: 'Jobs', icon: Users, color: 'text-primary', bg: 'bg-primary/10', desc: 'Connect with top companies looking for AI talent and find your dream role.' },
  ]

  return (
    <section className="py-20" aria-labelledby="developers-heading">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <motion.h2
              id="developers-heading"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-6"
            >
              For Developers
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg text-muted-foreground max-w-3xl mx-auto"
            >
              Join the world&apos;s largest AI & ML community and accelerate your career
            </motion.p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {developerFeatures.map(({ title, icon: Icon, color, bg, desc }, index) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Card className="border-border bg-card hover:border-primary/30 transition-all duration-300 transform hover:scale-105 group">
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-lg ${bg} flex items-center justify-center mb-4`}>
                      <Icon className={`w-6 h-6 ${color}`} />
                    </div>
                    <h3 className="text-xl font-semibold text-foreground mb-3 group-hover:text-primary transition-colors">
                      {title}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">{desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="text-center mt-12"
          >
            <Button size="lg" variant="outline" className="border-border text-foreground hover:bg-muted" asChild>
              <Link href="https://machinehack.com/hackathons" target="_blank" rel="noopener noreferrer">
                Start Your AI Journey
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

