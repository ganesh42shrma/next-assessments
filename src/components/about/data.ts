import { 
  Trophy, 
  Target, 
  Brain, 
  BookOpen, 
  BarChart3, 
  Users,
  Sparkles,
  Code,
  GraduationCap,
  Briefcase,
  Award,
  Zap
} from 'lucide-react'

export const partners = [
  { name: 'Accenture', logo: '/partners/accenture.png' },
  { name: 'TCS', logo: '/partners/tcs.png' },
  { name: 'Infosys', logo: '/partners/infosys.png' },
  { name: 'Wipro', logo: '/partners/wipro.png' },
  { name: 'HCL', logo: '/partners/hcl.png' },
  { name: 'Cognizant', logo: '/partners/cognizant.png' },
]

export const solutions = [
  {
    title: 'AI Assessments',
    description: 'Comprehensive AI skill assessments to evaluate and certify developer capabilities across various AI domains.',
    icon: Target,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  {
    title: 'Hackathons',
    description: 'Organize and participate in cutting-edge AI hackathons to discover top talent and innovative solutions.',
    icon: Trophy,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  {
    title: 'Corporate Training',
    description: 'Structured training programs designed to upskill your workforce in AI and machine learning technologies.',
    icon: GraduationCap,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  {
    title: 'Code Execution',
    description: 'Real-time code execution environment supporting multiple programming languages for hands-on assessments.',
    icon: Code,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  {
    title: 'AI Grading',
    description: 'Advanced AI-powered grading system providing detailed feedback and comprehensive evaluation reports.',
    icon: Brain,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  {
    title: 'Developer Advocacy',
    description: 'Build and engage developer communities through events, content, and strategic outreach programs.',
    icon: Users,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
]

export const metrics = [
  {
    label: 'Active Developers',
    value: 500000,
    suffix: '+',
    icon: Users,
    color: 'text-primary',
  },
  {
    label: 'Hackathons Hosted',
    value: 1000,
    suffix: '+',
    icon: Trophy,
    color: 'text-primary',
  },
  {
    label: 'Companies Served',
    value: 500,
    suffix: '+',
    icon: Briefcase,
    color: 'text-primary',
  },
  {
    label: 'Assessments Completed',
    value: 2000000,
    suffix: '+',
    icon: Award,
    color: 'text-primary',
  },
]

export const testimonials = [
  {
    quote: 'MachineHack has transformed how we assess and hire AI talent. The platform is intuitive, comprehensive, and delivers exactly what we need.',
    author: 'Rajesh Kumar',
    role: 'CTO, TechCorp India',
  },
  {
    quote: 'The AI-powered grading system saves us countless hours while providing deeper insights into candidate capabilities than traditional methods.',
    author: 'Priya Sharma',
    role: 'Head of Talent Acquisition, InnovateLabs',
  },
  {
    quote: 'Our developer community engagement has increased significantly since partnering with MachineHack for hackathons and assessments.',
    author: 'Amit Patel',
    role: 'VP Engineering, DataFlow Systems',
  },
]

