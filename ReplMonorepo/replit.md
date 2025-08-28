# Freight Inquiry Assistant

## Overview

A production-ready freight inquiry assistant web application designed for India-to-Germany air freight operations. The system automates the entire freight inquiry workflow from email ingestion and data extraction to pricing and quote generation. Built as a full-stack TypeScript application with a React frontend and Express backend, featuring AI-powered data extraction, automated pricing calculations, and comprehensive quote management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development builds
- **UI Components**: shadcn/ui component library built on Radix UI primitives for accessibility
- **Styling**: TailwindCSS with CSS variables for theming and responsive design
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe forms

### Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for database migrations and schema management
- **API Design**: RESTful API endpoints with structured error handling
- **Background Jobs**: Service layer for processing async tasks like email polling and data extraction

### Data Storage Solutions
- **Primary Database**: PostgreSQL hosted on Neon for production scalability
- **ORM**: Drizzle ORM with full TypeScript support and schema validation
- **Schema**: Comprehensive data model including inquiries, raw messages, extractions, shipments, quotes, and pricing tables
- **Migrations**: Version-controlled schema changes through Drizzle migrations

### Authentication and Authorization
- **Development Auth**: Simple email-based authentication for development environment
- **Session Management**: Express sessions with PostgreSQL session store
- **Future Extensions**: Placeholder structure for OAuth2 and magic link authentication

### Core Business Logic
- **Workflow Engine**: Multi-stage processing pipeline (Classify → Extract → Validate → Price → Send)
- **LLM Integration**: Provider-neutral abstraction layer for AI-powered data extraction from emails and attachments
- **Pricing Engine**: Rule-based pricing system with carrier rates, surcharges, and margin calculations
- **Volumetric Calculations**: Air freight specific weight calculations (volumetric vs gross weight)
- **IATA Normalization**: Airport code standardization for India-Germany routes

## External Dependencies

### Third-Party Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **OpenAI API**: LLM services for structured data extraction from freight inquiries
- **IMAP/SMTP**: Email processing for inbox monitoring and quote delivery
- **Gmail API**: Enhanced email integration with push notifications (webhook ready)
- **WhatsApp Business API**: Webhook endpoints for messaging integration (placeholder)

### Development Tools
- **Vite**: Frontend build tool with hot reload and optimized production builds
- **ESBuild**: Backend bundling for production deployment
- **TypeScript**: Full-stack type safety with shared schema definitions
- **Replit Integration**: Development environment plugins for runtime error handling

### PDF and Document Processing
- **Puppeteer**: PDF generation for formal quotes and documentation
- **WeasyPrint**: Alternative PDF generation engine (backend service)
- **Email Templates**: HTML template system for quote emails and PDFs

### UI and Design System
- **Radix UI**: Accessible component primitives for complex UI patterns
- **Lucide Icons**: Consistent icon system throughout the application
- **Inter Font**: Primary typography with web font optimization
- **CSS Variables**: Theme system supporting light/dark modes