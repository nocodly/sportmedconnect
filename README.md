# SportMedConnect 🏥⚽

> **Medical staffing platform for sports events** — connecting event organizers with verified medical service providers.

🔗 **Live:** [medsmc.com](https://medsmc.com)

---

## Overview

SportMedConnect is a full-stack web platform that helps sports event organizers find and hire qualified medical professionals (doctors, paramedics, physiotherapists) for tournaments, races, camps, and live sports events.

Built as a startup MVP to attract first investors and medical providers, the platform launched with a working registration flow, role-based dashboards, and real-time communication.

---

## Screenshots

| Landing Page | Role Selection | Provider Dashboard |
|---|---|---|
| Find the right medical provider for every sports event | Choose between Medical Provider or Event Organizer | Manage events, applications, and direct offers |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, React Router v7 |
| **UI** | Tailwind CSS, Radix UI, shadcn/ui, Framer Motion |
| **Backend / DB** | Supabase (PostgreSQL + Auth + Storage + Realtime) |
| **Auth** | Supabase Auth (email/password + OAuth) |
| **Email** | Resend API (transactional notifications) |
| **Maps** | Leaflet + React Leaflet |
| **Charts** | Recharts |
| **Forms** | React Hook Form |
| **Animations** | Framer Motion |

---

## Key Features

### Two-role system
- **Medical Service Provider** — create a profile, set specialties & sports experience, apply to events, receive direct job offers
- **Event Organizer** — publish events, review applications, send direct offers, manage accepted providers

### Authentication & Profiles
- Email/password registration with role selection
- Separate signup flows for doctors and organizers
- Profile management with specialties, sports, location

### Event Management
- Create and manage sports events with location (map picker), date/time, medical requirements
- Filter events by sport type, location, date, specialty needed
- Event detail pages with applicant management

### Communication
- Real-time chat between organizers and providers (Supabase Realtime)
- Direct job offer system (organizer → specific provider)
- Email notifications via Resend for key actions

### Dashboards
- Provider dashboard: active events, applications, offers received, orders history
- Organizer dashboard: my events, sent offers, applicants per event

---

## Project Structure

```
src/
├── components/        # Reusable UI components (DoctorCard, EventCard, Chat, etc.)
│   └── ui/           # shadcn/ui base components
├── contexts/          # React contexts (Auth, Role, Language, Supabase)
├── hooks/             # Custom hooks (useAuth, useGeolocation, useEventFiltering…)
├── pages/             # Route-level pages (Doctor/Client dashboards, events, chat)
├── services/          # Business logic (jobOfferService, databaseMonitor)
├── utils/             # Helpers (emailService, geocoding, validation)
└── lib/               # Supabase client, utils
```

---

## Getting Started

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/sportmedconnect.git
cd sportmedconnect

# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# Fill in your Supabase URL, anon key, and Resend API key

# Run dev server
npm run dev
```

### Environment Variables

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_RESEND_API_KEY=your_resend_api_key
```

---

## What I Built

- Designed and developed the full frontend from scratch
- Implemented **role-based routing** with protected routes per user type
- Built **real-time chat** using Supabase Realtime subscriptions
- Created **email notification system** with Resend for registrations, offers, and confirmations
- Integrated **map-based location picker** for events using Leaflet
- Developed **dual-role dashboard** architecture (Provider / Organizer views)
- Handled **Supabase Auth** with custom profile creation on signup

---

## Status

> MVP — built for investor presentations and early user acquisition. First medical providers onboarded. Platform live at [medsmc.com](https://medsmc.com).

---

*Built with React + Supabase + Tailwind CSS*
