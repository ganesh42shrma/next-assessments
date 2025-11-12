'use client'

import { ArrowRight } from 'lucide-react'
import React from 'react'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'

export function CtaSection() {
  return (
    <section className="py-20 bg-primary" aria-labelledby="cta-heading">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.h2
            id="cta-heading"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-primary-foreground mb-6"
          >
            Build an AI team without draining your time
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg text-primary-foreground/90 mb-8 max-w-2xl mx-auto"
          >
            Find out what our Enterprise Plan can do for your business.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <Button
              size="lg"
              className="bg-background hover:bg-background/90 text-foreground font-semibold px-8 py-4 text-lg"
              onClick={() => {
                window.open('https://business.machinehack.com/devrel/', '_blank')
              }}
            >
              Talk to our agent
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

