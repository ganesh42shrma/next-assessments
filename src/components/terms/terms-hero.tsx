'use client'

import { FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { motion } from 'framer-motion'

export default function TermsHero() {
  return (
    <section className="py-20 pt-24 pb-16 bg-gradient-to-br from-background via-muted/50 to-muted dark:from-black dark:via-neutral-950 dark:to-neutral-900">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 mb-6"
          >
            <Badge className="bg-primary/10 text-primary border-primary/30 px-4 py-2 text-sm font-medium">
              <FileText className="w-4 h-4 mr-2" />
              Legal Information
            </Badge>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6"
          >
            <span className="text-foreground">Terms and</span>
            <br />
            <span className="text-primary">Conditions</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-lg lg:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed"
          >
            Read MachineHack&apos;s terms and conditions. Understand the rules, restrictions, and agreements that govern your use of our AI hackathon platform.
          </motion.p>
        </div>
      </div>
    </section>
  )
}

