'use client'

import { Quote } from 'lucide-react'
import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { testimonials } from './data'
import { motion } from 'framer-motion'

export function TestimonialsSection() {
  return (
    <section className="py-20 bg-card/50" aria-labelledby="testimonials-heading">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <motion.h2
              id="testimonials-heading"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-6"
            >
              What Our Clients Say
            </motion.h2>
          </div>
          <div className="grid gap-6">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Card className="border-border bg-card">
                  <CardContent className="p-8 text-center">
                    <Quote className="w-12 h-12 text-primary mx-auto mb-6 opacity-50" />
                    <blockquote className="text-xl text-foreground mb-6 italic">
                      &ldquo;{testimonial.quote}&rdquo;
                    </blockquote>
                    <div>
                      <p className="font-semibold text-foreground">{testimonial.author}</p>
                      <p className="text-muted-foreground">{testimonial.role}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

