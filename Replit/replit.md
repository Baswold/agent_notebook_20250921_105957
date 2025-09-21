# Agentic Notebook

## Overview

This is an AI-powered note-taking application built with React and Node.js that provides intelligent assistance for writing and research. The application features autonomous AI analysis, slash commands, and contextual suggestions to help users develop their ideas more effectively. Users can create and manage notes while receiving real-time AI recommendations for research, clarification, expansion, and planning.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **State Management**: TanStack React Query for server state management and caching
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with JSON responses
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL (configured for Neon Database)
- **Development**: Vite middleware integration for hot reloading

### Data Storage Solutions
- **Primary Database**: PostgreSQL with three main tables:
  - `notes`: Core note storage with title, content, timestamps, and word count
  - `ai_suggestions`: AI-generated suggestions linked to notes with type categorization
  - `ai_processing_queue`: Queue system for autonomous AI processing tasks
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Validation**: Zod schemas for runtime type checking and API validation

### Authentication and Authorization
- **Session Management**: PostgreSQL session store using connect-pg-simple
- **Security**: Currently uses basic session-based authentication setup

### AI Integration Architecture
- **AI Provider**: OpenAI GPT-5 integration for content analysis
- **Processing Types**: 
  - Autonomous background analysis triggered by content changes
  - Manual slash commands for specific AI operations
  - Contextual suggestions with confidence scoring
- **Suggestion Categories**: Research, planning, clarification, expansion, and auto-suggestions
- **Queue System**: Asynchronous processing queue for AI tasks to prevent blocking

### Key Design Patterns
- **Component Composition**: Radix UI headless components with custom styling
- **Custom Hooks**: Abstracted data fetching and mutations using React Query
- **Type Safety**: End-to-end TypeScript with shared schemas between client and server
- **Responsive Design**: Mobile-first approach with sidebar layouts and command palette
- **Real-time Updates**: Query invalidation for immediate UI updates after mutations

## External Dependencies

### Core Infrastructure
- **Database**: Neon Database (serverless PostgreSQL)
- **AI Service**: OpenAI API (GPT-5 model)
- **Development Platform**: Replit (development environment integration)

### Key Libraries
- **Frontend**: React, TanStack React Query, Radix UI, Tailwind CSS, Wouter, React Hook Form
- **Backend**: Express.js, Drizzle ORM, Zod validation
- **AI Integration**: OpenAI SDK
- **Development Tools**: Vite, TypeScript, ESBuild
- **UI Components**: shadcn/ui component system with extensive Radix UI primitives

### Build and Development
- **Build System**: Vite for frontend, ESBuild for backend bundling
- **Package Manager**: npm with lockfile for dependency management
- **Development Server**: Integrated Vite dev server with Express middleware
- **TypeScript**: Strict configuration with path mapping for clean imports