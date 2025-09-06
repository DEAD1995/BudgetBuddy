# Budget Personnel - Personal Finance Management App

## Overview

This is a full-stack personal finance management application built with React (frontend) and Express.js (backend). The application allows users to track expenses, bills, and income with comprehensive reporting and analytics features. It uses a modern tech stack with TypeScript, Drizzle ORM, and shadcn/ui components.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for development and production builds
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Validation**: Zod schemas shared between frontend and backend
- **Session Management**: Express sessions with PostgreSQL store

### Development Environment
- **Platform**: Replit with Node.js 20
- **Database**: PostgreSQL 16
- **Hot Reload**: Vite HMR for frontend, tsx for backend development
- **Code Quality**: TypeScript strict mode with path aliases

## Key Components

### Database Schema
The application uses three main entities:
- **Expenses**: Track daily spending with categories (alimentation, transport, logement, etc.)
- **Bills**: Manage recurring and one-time bills
- **Income**: Record various income sources (salaire, freelance, investissement, etc.)

All entities include:
- Date tracking
- Decimal amounts (10,2 precision)
- Text descriptions
- Type/category classification
- Created timestamp

### API Routes
RESTful API with endpoints for:
- `/api/expenses` - CRUD operations for expenses
- `/api/bills` - CRUD operations for bills  
- `/api/income` - CRUD operations for income
- `/api/stats` - Monthly financial statistics
- `/api/transactions` - Combined transaction history
- `/api/categories` - Category-based breakdowns

### User Interface
Six main application views:
- **Dashboard**: Overview with monthly stats and charts
- **Expenses**: Expense management with category filtering
- **Bills**: Bill tracking (recurring vs one-time)
- **Income**: Income recording and management
- **Reports**: Detailed analytics and comparisons
- **History**: Transaction history with search and filtering

## Data Flow

1. **User Input**: Forms collect financial data with client-side validation
2. **API Calls**: TanStack Query manages server communication and caching
3. **Backend Processing**: Express routes validate and process requests
4. **Database Operations**: Drizzle ORM handles PostgreSQL interactions
5. **Response Handling**: Query client updates UI state automatically
6. **Real-time Updates**: Optimistic updates and cache invalidation

## External Dependencies

### Core Framework Dependencies
- React ecosystem (React, ReactDOM, React Hook Form)
- Express.js with TypeScript support
- Vite with React plugin and development tools

### Database & ORM
- Drizzle ORM with PostgreSQL dialect
- Neon Database serverless driver
- Database migration support via Drizzle Kit

### UI Components & Styling
- Radix UI primitives for accessibility
- Tailwind CSS for styling
- Chart.js for data visualization
- Lucide React for icons

### Development Tools
- TypeScript for type safety
- Zod for runtime validation
- TanStack Query for data fetching
- Wouter for lightweight routing

## Deployment Strategy

### Development
- **Command**: `npm run dev`
- **Process**: Concurrent frontend (Vite) and backend (tsx) development servers
- **Port**: Application serves on port 5000
- **Features**: Hot reload, error overlays, TypeScript checking

### Production Build
- **Frontend**: Vite builds optimized React bundle to `dist/public`
- **Backend**: esbuild compiles TypeScript server to `dist/index.js`
- **Assets**: Static files served from built frontend
- **Command**: `npm run build && npm run start`

### Deployment Target
- **Platform**: Replit Autoscale deployment
- **Build Process**: Automated via deployment configuration
- **Environment**: Production Node.js environment with PostgreSQL
- **External Port**: 80 (mapped from internal 5000)

## Security Features

### Encryption Service
The application includes a secure encryption service (`server/services/encryptionService.ts`) for protecting sensitive API keys and credentials:

**Security Features:**
- **AES-256-CBC encryption** with proper IV generation (16 bytes random IV per encryption)
- **Key derivation** using scryptSync to derive 32-byte keys from WALLET_SECRET_KEY
- **HMAC-SHA256 authentication** for data integrity and authenticity verification
- **Versioned format** (v1:iv:encrypted:hmac) for future key rotation support
- **Backward compatibility** to decrypt legacy encrypted data
- **Timing-safe comparison** to prevent timing attacks on HMAC verification

**Key Features:**
- Strong secret key validation (minimum 32 characters, complexity checks)
- API key format validation for Wave and Orange Money providers
- Secure key masking for logging purposes
- Proper error handling without information leakage

**Usage:**
```typescript
// Encrypt sensitive API keys
const encrypted = encryptionService.encryptApiKey(apiKey);
// Decrypt for usage
const decrypted = encryptionService.decryptApiKey(encrypted);
// Validate API key formats
const isValid = encryptionService.validateApiKeyForProvider('wave', apiKey);
```

## Changelog

- September 6, 2025. Major security overhaul of EncryptionService: replaced deprecated createCipher with createCipheriv, implemented proper key derivation with scrypt, added HMAC authentication for data integrity, implemented versioned encryption format with backward compatibility, and enhanced API key validation for Wave and Orange Money
- July 8, 2025. Implemented complete user authentication system with secure login/logout functionality, session management with PostgreSQL storage, and user profile display in sidebar
- June 26, 2025. Added PostgreSQL database integration, replaced in-memory storage with persistent database storage, and filtered Vite console messages for cleaner development experience
- June 21, 2025. Enhanced Excel import with drag-and-drop interface and made description column optional
- June 20, 2025. Added custom expense categories management and Excel import functionality
- June 19, 2025. Initial setup

## User Preferences

Preferred communication style: Simple, everyday language.