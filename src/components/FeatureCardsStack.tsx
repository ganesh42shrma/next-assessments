'use client'

import CardSwap, { Card as CardSwapCard } from '@/components/CardSwap'
import { CheckCircle, Users, FileText, BarChart3, Shield, Zap } from 'lucide-react'

export default function FeatureCardsStack() {
  return (
    <div className="relative w-full max-w-md card-swap-wrapper" style={{ height: '500px', overflow: 'visible' }}>
      <CardSwap
        cardDistance={60}
        verticalDistance={70}
        delay={5000}
        pauseOnHover={false}
        onCardClick={() => {}}
      >
        {/* @ts-expect-error - CardSwapCard accepts children but types are from JSX file */}
        <CardSwapCard className="border border-border/50 bg-card p-6 rounded-lg shadow-lg max-w-md">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">Multiple Question Types</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Support for MCQ, short answer, scenario-based, code, and audio questions
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Multiple Choice Questions
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Code Execution with Judge0
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Audio Response Recording
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Scenario-based Assessments
            </li>
          </ul>
        </CardSwapCard>

        {/* @ts-expect-error - CardSwapCard accepts children but types are from JSX file */}
        <CardSwapCard className="border border-border/50 bg-card p-6 rounded-lg shadow-lg max-w-md">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <Zap className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">AI-Powered Grading</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Advanced AI evaluation with detailed feedback and suggestions
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Hugging Face AI Integration
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Detailed Feedback Generation
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              PII and Toxicity Detection
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Rubric-based Scoring
            </li>
          </ul>
        </CardSwapCard>

        {/* @ts-expect-error - CardSwapCard accepts children but types are from JSX file */}
        <CardSwapCard className="border border-border/50 bg-card p-6 rounded-lg shadow-lg max-w-md">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <Users className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">Role-Based Access</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Secure access control for admins, HR, and users
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Admin: Full System Control
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              HR: Results & Reports
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Users: Take Assessments
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Secure Authentication
            </li>
          </ul>
        </CardSwapCard>

        {/* @ts-expect-error - CardSwapCard accepts children but types are from JSX file */}
        <CardSwapCard className="border border-border/50 bg-card p-6 rounded-lg shadow-lg max-w-md">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <BarChart3 className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">Analytics & Reports</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Comprehensive reporting and analytics for better insights
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              PDF Report Generation
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Email Results Delivery
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Performance Analytics
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Detailed Score Breakdowns
            </li>
          </ul>
        </CardSwapCard>

        {/* @ts-expect-error - CardSwapCard accepts children but types are from JSX file */}
        <CardSwapCard className="border border-border/50 bg-card p-6 rounded-lg shadow-lg max-w-md">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">Security & Compliance</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Enterprise-grade security and data protection
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Secure AWS S3 Storage
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Email Integration (SES)
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Data Encryption
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Audit Logging
            </li>
          </ul>
        </CardSwapCard>

        {/* @ts-expect-error - CardSwapCard accepts children but types are from JSX file */}
        <CardSwapCard className="border border-border/50 bg-card p-6 rounded-lg shadow-lg max-w-md">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
            <Zap className="w-6 h-6 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">Modern Technology</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Built with the latest technologies for performance and scalability
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Next.js 15 with App Router
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              TypeScript & MongoDB
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Redux State Management
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              Responsive Design
            </li>
          </ul>
        </CardSwapCard>
      </CardSwap>
    </div>
  )
}

