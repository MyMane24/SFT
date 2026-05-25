# MyMane.in CRM/WMS — Detailed MVP Structure

## 1. MVP Vision

The MVP (Minimum Viable Product) for MyMane.in should not attempt to build a complete enterprise real-estate ecosystem from Day 1.

The first version should solve the three biggest operational problems:

1. Lead leakage
2. Property data leakage
3. Manual coordination between sales, field agents, and documentation teams

The MVP should focus on:
- Centralized lead management
- Property inventory management
- Secure owner-data access
- Site visit workflow
- Payment-triggered access control
- WhatsApp-based communication

The goal of the MVP is to:
- Replace Excel + WhatsApp chaos
- Enable operational visibility
- Create measurable lead-to-revenue tracking
- Build a scalable operational foundation

---

# 2. Recommended MVP Architecture

## A. High-Level Architecture

```text
Customer Channels
 ├── Website
 ├── WhatsApp
 ├── Telephony
 ├── Meta Lead Forms
 └── Sales Team Manual Entry

        ↓

API Gateway (.NET 8)

        ↓

Core Services
 ├── Lead Service
 ├── Property Service
 ├── User & Role Service
 ├── Payment Service
 ├── Site Visit Service
 ├── Notification Service
 └── Media Service

        ↓

PostgreSQL Database
Redis Cache
RabbitMQ Queue

        ↓

Applications
 ├── Admin Dashboard (React)
 └── Android Field App (Flutter)
```

---

# 3. MVP Modules (Priority-Based)

# MODULE 1 — Authentication & Role Management

## Purpose
Protect sensitive owner data and create permission-based workflows.

## Roles

### 1. Ops Head
- Full system access
- Assign leads
- View analytics
- Access all property data
- Manage payments
- Approve listings

### 2. Sales Associate
- Access assigned leads
- View masked owner numbers
- Trigger payments
- Schedule site visits
- Upload call notes

### 3. Documentation Team
- Verify property documents
- Assign urgency score
- Approve/reject listings
- Upload legal documents

### 4. Field Associate
- View assigned site visits only
- Upload photos/videos
- Capture GPS location
- Add visit remarks
- Cannot access owner contact details

## Features
- JWT Authentication
- Role-Based Access Control (RBAC)
- Login history
- Device/session tracking
- Password reset
- Activity logs

## MVP APIs
- Login
- Logout
- Create User
- Assign Role
- Reset Password
- Get Permissions

---

# MODULE 2 — Lead Management System

## Purpose
Centralize all incoming customer inquiries.

## Lead Sources
- Website form
- WhatsApp chatbot
- Telephony calls
- Meta lead ads
- Manual entry
- Google ads

## Lead Stages

```text
New Lead
→ Contacted
→ Interested
→ Site Visit Scheduled
→ Visit Completed
→ Negotiation
→ Payment Pending
→ Paid
→ Closed
→ Lost
```

## Lead Fields

### Basic Information
- Lead ID
- Name
- Mobile Number
- Email
- City
- Budget
- Requirement Type
  - Rental
  - Purchase
  - Commercial

### Source Tracking
- Source channel
- Campaign ID
- Ad source
- UTM data
- Assigned sales associate

### Activity Tracking
- Call logs
- WhatsApp history
- Notes
- Follow-up dates
- Payment status

## MVP Features
- Duplicate detection
- Auto lead assignment
- Search/filter system
- Follow-up reminders
- Lead activity timeline
- CSV import/export
- Bulk actions

## Dashboard Widgets
- Leads today
- Conversion ratio
- Active follow-ups
- Revenue generated
- Source performance

---

# MODULE 3 — Property Inventory System

## Purpose
Manage all listed properties in one centralized system.

## Property Types
- Residential
- Commercial
- Rental
- Plot/Land
- Villa
- Apartment

## Property Data

### Public Data
- Locality
- Price
- Bedrooms
- Area
- Photos
- Amenities
- Description

### Private Data
- Exact address
- GPS coordinates
- Owner details
- Documentation files
- Internal notes

## Property Status Flow

```text
Draft
→ Verification Pending
→ Verified
→ Published
→ On Hold
→ Sold/Rented
→ Archived
```

## MVP Features
- Property CRUD
- Photo upload
- Document upload
- Approval workflow
- Property tagging
- Search & filtering
- Listing expiration
- Property ownership mapping

## Security Rules
- Field staff see only limited data
- Owner numbers masked
- Documents visible only to authorized users

---

# MODULE 4 — Site Visit Workflow Management

## Purpose
Coordinate field operations efficiently.

## Workflow

```text
Lead Interested
→ Site Visit Scheduled
→ Field Associate Assigned
→ Visit Conducted
→ Photos Uploaded
→ Feedback Submitted
→ Lead Updated
```

## Site Visit Features
- Assign field associate
- Visit calendar
- GPS capture
- Photo/video uploads
- Visit remarks
- Property condition report
- Route assistance

## Mobile App Features

### Field Dashboard
- Today's visits
- Upcoming visits
- Completed visits

### Visit Screen
- Start visit
- Capture location
- Upload media
- Add comments
- Complete visit

## MVP Mobile Constraints
To reduce complexity:
- Android-only initially
- Offline sync not required in V1
- Basic media compression

---

# MODULE 5 — Payment & Subscription Engine

## Purpose
Automate payment collection and lead unlocking.

## Subscription Logic

### Rental Leads
- ₹500–₹600 package
- 10 contacts
- 30-day validity

### Sales Leads
- Manual pricing initially
- Flexible plans later

## Workflow

```text
Sales Associate Triggers Payment
→ Payment Link Generated
→ Customer Pays
→ Webhook Received
→ Credits Added
→ Property Access Enabled
→ WhatsApp Confirmation Sent
```

## Payment Integrations
- Razorpay
- Cashfree
- UPI QR
- Net Banking
- Cards

## MVP Features
- Payment link generation
- Payment verification
- Credit allocation
- Expiry tracking
- Invoice generation
- Transaction logs

## Important Recommendation
Avoid building custom accounting.
Use Razorpay/Cashfree dashboards for financial reporting in MVP.

---

# MODULE 6 — WhatsApp Automation

## Purpose
Reduce manual communication overhead.

## WhatsApp Use Cases
- Lead acknowledgment
- Property sharing
- Payment reminders
- Payment success
- Site visit reminders
- Document requests

## MVP Features
- Template-based messaging
- Auto-trigger workflows
- PDF sharing
- Property links
- Follow-up reminders

## Recommended Stack
- Meta WhatsApp Business API
- Interakt / AiSensy / WATI (faster MVP option)

## Important Recommendation
Do NOT build your own WhatsApp engine initially.
Use a provider layer.

---

# MODULE 7 — Telephony Integration

## Purpose
Track calls and protect owner privacy.

## Features
- Click-to-call
- Call recording
- Virtual number masking
- Call logs
- Call duration tracking
- Lead-call mapping

## Recommended Providers
- Exotel
- Knowlarity
- SuperPhone

## MVP Recommendation
Implement:
- Call logging
- Masking
- Recording URLs

Avoid:
- AI transcription
- Sentiment analysis
- Advanced analytics

---

# MODULE 8 — Analytics & Reporting

## Purpose
Give operational visibility.

## Reports
- Lead conversion
- Source performance
- Sales associate performance
- Property performance
- Revenue reports
- Visit completion rate

## MVP Dashboard KPIs
- Total leads
- Active leads
- Payments collected
- Site visits today
- Conversion ratio
- Revenue trend

## Recommendation
Keep reporting simple in MVP.
Advanced BI can come later.

---

# 4. MVP Database Design

## Core Tables

### Users
- id
- role_id
- name
- mobile
- email
- status

### Leads
- id
- source
- assigned_to
- status
- budget
- notes

### Properties
- id
- owner_id
- type
- location
- urgency_score
- status

### SiteVisits
- id
- property_id
- lead_id
- field_associate_id
- visit_status

### Payments
- id
- lead_id
- amount
- gateway_reference
- payment_status

### Documents
- id
- property_id
- file_url
- uploaded_by

### ActivityLogs
- id
- user_id
- action
- timestamp

---

# 5. MVP User Journeys

# Journey 1 — Rental Lead Purchase

```text
Customer sees property
→ Clicks inquiry
→ Lead created
→ Sales calls customer
→ Payment link shared
→ Customer pays
→ CRM allocates credits
→ WhatsApp sends property details
```

---

# Journey 2 — Property Verification

```text
Owner submits property
→ Documentation verifies docs
→ Field associate visits site
→ Urgency score assigned
→ Ops approves listing
→ Property published
```

---

# Journey 3 — Site Visit Workflow

```text
Lead interested
→ Sales schedules visit
→ Field associate receives task
→ Visit completed
→ Media uploaded
→ Lead status updated
```

---

# 6. Recommended MVP Timeline

## Phase 1 — Core CRM (6 Weeks)
- Authentication
- Lead management
- Property inventory
- Role management
- Dashboard

## Phase 2 — Integrations (4 Weeks)
- WhatsApp
- Telephony
- Payments
- Notifications

## Phase 3 — Field Operations (4 Weeks)
- Android app
- Site visits
- GPS/media uploads

## Phase 4 — Stabilization (2 Weeks)
- Bug fixes
- Performance tuning
- Security audit
- UAT

Total Recommended MVP Duration:
16 Weeks

---

# 7. Recommended Team Structure

## Technical Team

### 1 Backend Developer (.NET)
- APIs
- Database
- Integrations
- Security

### 1 Frontend Developer (React)
- Dashboard
- CRM UI
- Reporting

### 1 Flutter Developer
- Android app
- Camera/GPS
- Site visit workflows

### 1 QA + Support
- Testing
- UAT
- Deployment support

### 1 Technical Architect/PM
- Requirement alignment
- Workflow design
- DevOps coordination

---

# 8. Critical MVP Decisions

## What SHOULD Be Built in MVP

### High Priority
- Lead management
- Property management
- Role permissions
- Payment workflow
- WhatsApp triggers
- Site visit workflows
- Call masking

### Medium Priority
- Reporting
- PDF generation
- GPS tracking

---

## What SHOULD NOT Be Built in MVP

### Avoid Initially
- AI recommendation engine
- Full ERP/accounting
- Advanced analytics
- iOS app
- Multi-city architecture
- Dynamic pricing engine
- AI chatbot training
- Predictive lead scoring
- Offline-first architecture

Reason:
These increase cost, complexity, and delivery risk.

---

# 9. Scalability Strategy

## After MVP Success

### Phase 2 Expansion
- AI lead scoring
- Broker marketplace
- Customer app
- Multi-city expansion
- Advanced analytics
- Auto property matching
- Document OCR
- Voice AI

### Phase 3 Expansion
- Franchise model
- Builder onboarding
- B2B dashboards
- Investor analytics
- Legal workflow engine

---

# 10. Technical Risk Analysis

## Major Risks

### 1. WhatsApp API Restrictions
Mitigation:
Use approved providers.

### 2. Data Leakage by Employees
Mitigation:
Strict RBAC + audit logs.

### 3. Poor Field Connectivity
Mitigation:
Lightweight mobile app.

### 4. Scaling Telephony Costs
Mitigation:
Track call efficiency.

### 5. Duplicate Leads
Mitigation:
Mobile-number deduplication.

---

# 11. Recommended Deployment Stack

## Infrastructure

### Backend Hosting
- Azure App Service
OR
- AWS ECS

### Database
- PostgreSQL managed instance

### Media Storage
- AWS S3
OR
- Azure Blob Storage

### CDN
- Cloudflare

### Monitoring
- Sentry
- Grafana
- UptimeRobot

### CI/CD
- GitHub Actions

---

# 12. Final MVP Recommendation

The MVP should position MyMane.in as:

"A tech-enabled real estate operations platform built for secure, scalable, workflow-driven property transactions in unorganized markets."

The biggest competitive advantage is NOT the website.

The competitive advantage is:
- Controlled information flow
- Fast lead handling
- Secure owner-data protection
- Operational efficiency
- Telephony masking
- Workflow automation

The MVP should therefore prioritize:

1. Workflow reliability
2. Data governance
3. Team coordination
4. Mobile field operations
5. Payment-triggered automation

More than flashy UI or unnecessary AI features.

