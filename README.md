# Assessment Platform MVP

A comprehensive role-based assessment platform built with Next.js 15, TypeScript, MongoDB, and AI-powered grading.

## 🚀 Features

### Core Functionality
- **Multiple Question Types**: MCQ, Short Answer, Scenario-based, Code, and Audio questions
- **AI-Powered Grading**: Integration with Hugging Face Inference SDK for intelligent evaluation using Kimi-K2-Instruct model
- **Code Execution**: Judge0 Cloud API (unified multi-language support with stdin for all languages)
- **Role-Based Access Control**: Admin, HR, and User roles with appropriate permissions
- **Audio Recording**: S3 storage for audio responses with transcription
- **PDF Reports**: Automated report generation with detailed feedback
- **Email Integration**: AWS SES for invitations and results delivery

### Question Types
1. **Multiple Choice (MCQ)**: Radio button selection with correct answer validation
2. **Short Answer**: Text input with AI-powered evaluation
3. **Scenario-based**: Detailed text responses with comprehensive AI feedback
4. **Code Questions**: Monaco editor with Judge0 execution and testing
5. **Audio Questions**: Voice recording with S3 storage and transcription

### User Roles
- **Admin**: Full system control, question/assignment management
- **HR**: Results viewing, PDF generation, email distribution
- **User**: Assessment taking, results viewing

## 🛠 Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, ShadCN UI
- **State Management**: Redux Toolkit
- **Backend**: Next.js API Routes, Node.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: NextAuth.js with JWT
- **External Services**:
  - Hugging Face Inference SDK (AI grading with Kimi-K2-Instruct)
  - Judge0 Cloud API (code execution for all supported languages)
  - AWS SES (email service)
  - AWS S3 (audio storage)
- **Testing**: Vitest, Testing Library, MSW

## 📋 Prerequisites

- Node.js 18+ 
- MongoDB instance
- AWS account (for SES and S3)
- Judge0 Cloud API account (get API key from https://judge0.com or RapidAPI)
- Hugging Face API account (with access to Kimi-K2-Instruct model)

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd assessment-platform
npm install
```

### 2. Environment Setup

Copy the environment template and fill in your credentials:

```bash
cp env.example .env.local
```

Update `.env.local` with your actual values:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/assessment-platform

# NextAuth
NEXTAUTH_SECRET=your-secret-key-here
NEXTAUTH_URL=http://localhost:3000

# AWS Configuration
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_SES_FROM_EMAIL=noreply@yourdomain.com
AWS_S3_BUCKET=assessment-audio-responses

# Judge0 Cloud API (Code Execution)
# Get your API key from https://judge0.com or your Judge0 Cloud provider dashboard
JUDGE0_API_KEY=your-judge0-api-key-here
# Base URL for Judge0 Cloud API (commonly https://api.judge0.com or RapidAPI endpoint)
JUDGE0_API_BASE_URL=https://api.judge0.com
# Optional: If using RapidAPI-hosted Judge0, uncomment and set these:
# JUDGE0_RAPIDAPI_KEY=your-rapidapi-key
# JUDGE0_RAPIDAPI_HOST=judge0-ce.p.rapidapi.com

# Hugging Face API (AI Grading)
HUGGINGFACE_API_KEY=your-huggingface-api-key
HUGGINGFACE_MODEL=moonshotai/Kimi-K2-Instruct

# Environment
NODE_ENV=development
```

**Note on Hugging Face Model:**
The platform uses the official `@huggingface/inference` SDK with Kimi-K2-Instruct for AI grading. Kimi-K2-Instruct is optimized for assessment grading and natural language understanding. Alternative models you can use:
- `moonshotai/Kimi-K2-Instruct` (default, excellent for grading)
- `mistralai/Mistral-7B-Instruct-v0.2` (alternative instruction model)
- `meta-llama/Llama-3.1-8B-Instruct` (general instruction following)
- `codellama/CodeLlama-7b-Instruct-hf` (code-focused grading)

Simply update the `HUGGINGFACE_MODEL` environment variable to switch models.

### 3. Database Setup

Seed the database with sample data:

```bash
npm run seed
```

This creates:
- Admin user: `admin@assessment.com` / `admin123`
- HR user: `hr@assessment.com` / `hr123`
- Test users: `john@example.com`, `jane@example.com`, `bob@example.com` / `user123`
- Sample questions and assignments

### 4. Start Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` to see the application.

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (admin)/           # Admin-only routes
│   ├── (hr)/              # HR-only routes
│   ├── (user)/            # User-only routes
│   ├── (auth)/            # Authentication routes
│   └── api/               # API routes
├── components/            # React components
│   ├── ui/               # ShadCN UI components
│   ├── questions/        # Question type components
│   └── ...               # Other components
├── lib/                  # Utility libraries
│   ├── db.ts            # MongoDB connection
│   ├── sesMailer.ts     # AWS SES integration
│   ├── s3Client.ts      # AWS S3 integration
│   ├── judge0Client.ts  # Judge0 Cloud API integration
│   ├── aiEvaluator.ts   # Hugging Face SDK integration with Kimi-K2-Instruct
│   └── pdfGenerator.ts  # PDF report generation
├── models/               # Mongoose models
├── store/                # Redux store and slices
├── types/                # TypeScript type definitions
└── utils/                # Utility functions
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user (admin only)
- `POST /api/auth/reset-password` - Request password reset
- `POST /api/auth/reset-password/confirm` - Confirm password reset

### Questions
- `GET /api/questions` - List questions (admin/hr)
- `POST /api/questions` - Create question (admin)
- `GET /api/questions/[id]` - Get question details
- `PATCH /api/questions/[id]` - Update question (admin)
- `DELETE /api/questions/[id]` - Delete question (admin)

### Assignments
- `GET /api/assignments` - List assignments (admin/hr)
- `POST /api/assignments` - Create assignment (admin)
- `GET /api/assignments/[id]` - Get assignment details
- `PATCH /api/assignments/[id]` - Update assignment (admin)
- `POST /api/assignments/[id]/activate` - Activate assignment (admin)
- `DELETE /api/assignments/[id]` - Delete assignment (admin)

### Submissions
- `GET /api/attempts/[assignmentId]` - Get/create submission
- `POST /api/attempts/save-progress` - Save progress
- `POST /api/attempts/[id]/submit` - Submit assessment
- `GET /api/submissions/[id]` - Get submission details

### Grading
- `POST /api/grade` - Trigger manual grading (admin/hr)

### HR Dashboard
- `GET /api/hr/submissions` - List submissions with filters
- `GET /api/hr/submissions/[id]/pdf` - Generate PDF report
- `POST /api/hr/submissions/[id]/send-email` - Send results email

## 🧪 Testing

Run the test suite:

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:ui

# Run tests once
npm run test:run

# Run with coverage
npm run test:coverage
```

## 🚀 Deployment

### Environment Variables
Ensure all environment variables are set in your production environment.

### Database
- Set up a production MongoDB instance
- Run the seed script to create initial data

### AWS Services
- Configure SES for email sending
- Set up S3 bucket for audio storage
- Ensure proper IAM permissions

### Build and Deploy
```bash
npm run build
npm start
```

## 🔒 Security Features

- JWT-based authentication with NextAuth.js
- Role-based access control with middleware
- Password hashing with bcrypt
- Input validation with Zod schemas
- XSS protection with React escaping
- CSRF protection via NextAuth
- Secure S3 presigned URLs
- Environment variable protection

## 📊 Monitoring and Logging

- Structured logging for all major operations
- Error tracking and handling
- Audit logs for submissions and grading
- Performance monitoring for external API calls

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the documentation
- Review the API reference
- Contact the development team

## 🎯 Roadmap

- [ ] Real-time collaboration features
- [ ] Advanced analytics dashboard
- [ ] Mobile app support
- [ ] Integration with HR systems
- [ ] Advanced question types
- [ ] Multi-language support
- [ ] Video question support
- [ ] Plagiarism detection