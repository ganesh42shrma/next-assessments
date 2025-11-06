# Seed Data Reference

This document describes the seed data created by running `npm run seed` (or `tsx scripts/seed.ts`).

## Super Admin

**Login Credentials:**
- Email: `superadmin@machinehack.com`
- Password: `superadmin123`
- Role: `superadmin`
- Organization: None (superadmin doesn't belong to any organization)

## Organization 1: TechCorp

**Organization Details:**
- Name: TechCorp
- Slug: `techcorp`
- Domain: `techcorp.com`
- Plan: Professional
- Status: Active

### Users

**Admin:**
- Email: `admin@techcorp.com`
- Password: `admin123`
- Role: `admin`

**HR:**
- Email: `hr@techcorp.com`
- Password: `hr123`
- Role: `hr`

**Candidates (3 users):**
- `alice@techcorp.com` / `user123`
- `bob@techcorp.com` / `user123`
- `charlie@techcorp.com` / `user123`

### Questions (3 total)

1. **MCQ Question** - Version Control Systems
   - Type: Multiple Choice
   - Max Score: 5 points
   - Topic: Git and version control

2. **Short Answer Question** - Synchronous vs Asynchronous
   - Type: Short Answer
   - Max Score: 10 points
   - Topic: Programming concepts

3. **Code Question** - Two Sum Problem
   - Type: Code
   - Max Score: 20 points
   - Languages: JavaScript, Python
   - Topic: Algorithms and data structures

### Assignments

1. **Full-Stack Developer Assessment**
   - Status: Active
   - Duration: 120 minutes (2 hours)
   - Questions: All 3 questions
   - Assigned to: All 3 candidates

## Organization 2: DataSolutions

**Organization Details:**
- Name: DataSolutions
- Slug: `datasolutions`
- Domain: `datasolutions.com`
- Plan: Enterprise
- Status: Active

### Users

**Admin:**
- Email: `admin@datasolutions.com`
- Password: `admin123`
- Role: `admin`

**HR:**
- Email: `hr@datasolutions.com`
- Password: `hr123`
- Role: `hr`

**Candidates (2 users):**
- `david@datasolutions.com` / `user123`
- `emma@datasolutions.com` / `user123`

### Questions (3 total)

1. **Scenario Question** - Security Incident Response
   - Type: Scenario
   - Max Score: 15 points
   - Topic: Security and Git best practices

2. **Audio Question** - Performance Debugging
   - Type: Audio
   - Max Score: 12 points
   - Topic: Debugging and performance optimization

3. **Short Answer Question** - Database Indexing
   - Type: Short Answer
   - Max Score: 10 points
   - Topic: Database concepts

### Assignments

1. **Technical Assessment**
   - Status: Draft
   - Duration: 90 minutes (1.5 hours)
   - Questions: All 3 questions
   - Assigned to: Both candidates

## Data Isolation

All data is properly isolated by organization:
- Users can only see data from their organization
- Questions are organization-specific
- Assignments are organization-specific
- Super admin can see all organizations

## Running the Seed Script

```bash
# Using npm script (if configured)
npm run seed

# Or directly with tsx
npx tsx scripts/seed.ts

# Or with ts-node
npx ts-node scripts/seed.ts
```

## Notes

- All passwords are hashed automatically by the User model's pre-save hook
- All users have `emailVerified: true` for easy testing
- Each organization has different question types to demonstrate variety
- TechCorp has an active assignment, DataSolutions has a draft assignment
- Super admin can manage both organizations

