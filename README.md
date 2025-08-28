# DevJournal - Developer Journaling App

A full-stack developer-focused journaling app that allows users to log daily coding activities, moods, and blockers with AI-generated weekly summaries and visual analytics.

## Features

### MVP Features ✅
- **Authentication**: Sign up/Login with email + password, Google OAuth support
- **Daily Journal Entries**: Rich-text/markdown editor, mood selection, automatic date/time tracking
- **Timeline View**: Calendar-style or timeline feed of entries with edit/delete capabilities
- **Dashboard**: Today's entry quick form, recent entries list, mood selector widget

### Advanced Features ✨
- **AI Weekly Summaries**: Backend aggregates past 7 entries and generates insights using OpenAI/Gemini
- **Analytics & Visualizations**: Mood trend graphs, productivity streak counter, tag usage statistics
- **Reminders & Notifications**: Email or push notifications for daily entries
- **Export & Sharing**: Export entries as PDF/Markdown, shareable summary links

## Tech Stack

### Frontend
- **Next.js 14** with React 18 and TypeScript
- **TailwindCSS** for styling
- **shadcn/ui** for modern UI components
- **Recharts** for data visualization
- **React Router** for navigation

### Backend
- **Express.js** API server
- **Supabase** (PostgreSQL) for database and authentication
- **OpenAI/Gemini API** for AI-generated summaries

### Deployment
- **Vercel** for frontend and API
- **Supabase** for database hosting

## Getting Started

### Prerequisites
- Node.js 18+ installed
- Supabase account (free tier available)
- OpenAI or Gemini API key (optional, for AI features)

### Installation

1. **Clone and install dependencies**:
   ```bash
   git clone <your-repo-url>
   cd DevJournal
   npm install
   ```

2. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Fill in your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   VITE_OPENAI_API_KEY=your_openai_api_key  # Optional
   ```

3. **Set up Supabase database**:
   - Create a new Supabase project
   - Run the SQL scripts from `/.trae/documents/DevJournal_Technical_Architecture.md`
   - Enable Row Level Security (RLS) policies

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   
   This will start both the frontend (Vite) and backend (Express) servers concurrently.

### Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run client:dev` - Start only the frontend development server
- `npm run server:dev` - Start only the backend development server
- `npm run build` - Build the frontend for production
- `npm run preview` - Preview the production build
- `npm run lint` - Run ESLint
- `npm run check` - Run TypeScript type checking

## Project Structure

```
DevJournal/
├── api/                    # Express.js backend
│   ├── routes/            # API route handlers
│   │   ├── auth.ts       # Authentication routes
│   │   ├── journal.ts    # Journal CRUD operations
│   │   ├── summary.ts    # AI summary generation
│   │   └── analytics.ts  # Analytics and metrics
│   ├── app.ts            # Express app configuration
│   └── server.ts         # Server entry point
├── src/                   # React frontend
│   ├── components/       # React components
│   │   ├── ui/          # shadcn/ui components
│   │   ├── auth/        # Authentication components
│   │   ├── journal/     # Journal-related components
│   │   ├── analytics/   # Analytics components
│   │   └── dashboard/   # Dashboard components
│   ├── hooks/           # Custom React hooks
│   ├── lib/             # Utility libraries
│   │   └── supabase/    # Supabase client configuration
│   ├── pages/           # Page components
│   ├── types/           # TypeScript type definitions
│   └── App.tsx          # Main app component with routing
├── .trae/documents/      # Project documentation
└── public/              # Static assets
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Journal
- `GET /api/journal` - List user's entries
- `GET /api/journal/:id` - Get specific entry
- `POST /api/journal` - Create new entry
- `PUT /api/journal/:id` - Update entry
- `DELETE /api/journal/:id` - Delete entry

### AI Summary
- `GET /api/summary/weekly` - Generate weekly summary
- `GET /api/summary/monthly` - Generate monthly summary

### Analytics
- `GET /api/analytics/mood-trends` - Mood trend data
- `GET /api/analytics/productivity` - Productivity metrics
- `GET /api/analytics/tags` - Tag usage statistics
- `GET /api/analytics/overview` - Dashboard overview data

## Database Schema

The application uses PostgreSQL with the following main tables:
- `users` - User profiles and preferences
- `journal_entries` - Daily journal entries with mood and content
- `tags` - Categorization tags for entries
- `entry_tags` - Junction table for entry-tag relationships
- `ai_summaries` - Generated AI summaries for time periods

See the technical architecture document for complete schema details.

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support, please check the documentation in `/.trae/documents/` or open an issue on GitHub.
