# DevJournal - Product Requirements Document

## 1. Product Overview
DevJournal is a full-stack developer-focused journaling app that allows users to log daily coding activities, moods, and blockers with AI-generated weekly summaries and visual analytics.
- Helps developers track progress, reflect on habits, and stay motivated in their coding journey through timeline views and mood/productivity trend analysis.
- Targets the developer productivity market by combining journaling with data-driven insights and AI-powered reflection tools.

## 2. Core Features

### 2.1 User Roles
| Role | Registration Method | Core Permissions |
|------|---------------------|------------------|
| Developer User | Email + password registration, Google OAuth optional | Can create/edit journal entries, view analytics, generate AI summaries |
| Premium User | Subscription upgrade | Additional features like advanced analytics, export options, and enhanced AI insights |

### 2.2 Feature Module
Our DevJournal requirements consist of the following main pages:
1. **Authentication page**: sign up/login forms, Google OAuth integration, user profile setup.
2. **Dashboard page**: today's entry quick form, recent entries list, mood selector widget, productivity streak counter.
3. **Timeline page**: calendar-style or timeline feed of entries, entry editing/deletion capabilities.
4. **Journal Entry page**: rich-text/markdown editor, mood selection, title input, date/time tracking.
5. **Analytics page**: mood trend graphs, productivity visualizations, weekly summary display.
6. **Profile page**: user settings, export options, notification preferences.

### 2.3 Page Details
| Page Name | Module Name | Feature description |
|-----------|-------------|---------------------|
| Authentication | Sign Up/Login Form | Create account with email/password, Google OAuth integration, form validation and error handling |
| Authentication | User Profile Setup | Basic user information collection, profile picture upload, initial preferences |
| Dashboard | Quick Entry Form | Today's journal entry creation with title, mood selector, and rich-text input |
| Dashboard | Recent Entries List | Display last 5-7 entries with preview, quick edit/delete actions |
| Dashboard | Mood Widget | Visual mood selector with emoji options (😃/😐/😞/😫), mood trend indicator |
| Dashboard | Productivity Streak | Counter showing consecutive days with entries, motivational badges |
| Timeline | Calendar View | Month/week calendar display with entry indicators, date navigation |
| Timeline | Timeline Feed | Chronological list of all entries with filtering and search capabilities |
| Timeline | Entry Management | Edit, delete, and duplicate existing entries with confirmation dialogs |
| Journal Entry | Rich Text Editor | Markdown-supported editor for detailed coding notes and reflections |
| Journal Entry | Mood Selection | Comprehensive mood picker with custom emotions and intensity levels |
| Journal Entry | Auto-save | Automatic saving of draft entries, timestamp tracking |
| Analytics | Mood Trends | Line/bar charts showing mood patterns over time using Recharts |
| Analytics | Productivity Metrics | Visualizations for entry frequency, word count trends, coding activity |
| Analytics | AI Weekly Summary | Display AI-generated insights from past 7 entries highlighting patterns and blockers |
| Profile | User Settings | Account management, password change, notification preferences |
| Profile | Export Options | PDF/Markdown export of entries, data backup functionality |
| Profile | Sharing Controls | Privacy settings, shareable summary link generation |

## 3. Core Process
**Developer User Flow:**
Users start at the Dashboard after authentication, where they can quickly create today's entry or view recent entries. They navigate to the Timeline page to browse historical entries and use the Analytics page to view trends and AI-generated weekly summaries. The Journal Entry page provides detailed editing capabilities for comprehensive reflection.

**Entry Creation Flow:**
Users access the quick entry form on Dashboard or detailed Journal Entry page, select their current mood, write their coding activities and reflections, then save with automatic timestamp. The system auto-saves drafts and allows editing of past entries through the Timeline view.

```mermaid
graph TD
  A[Authentication Page] --> B[Dashboard]
  B --> C[Quick Entry Form]
  B --> D[Timeline Page]
  B --> E[Analytics Page]
  C --> F[Journal Entry Page]
  D --> F
  F --> B
  E --> G[AI Weekly Summary]
  B --> H[Profile Page]
  H --> I[Export/Settings]
```

## 4. User Interface Design
### 4.1 Design Style
- **Primary Colors**: Deep blue (#1e40af) and emerald green (#059669) for productivity and growth themes
- **Secondary Colors**: Neutral grays (#6b7280, #f3f4f6) with dark mode variants (#1f2937, #111827)
- **Button Style**: Rounded corners (8px radius), subtle shadows, hover animations with color transitions
- **Font**: Inter or system fonts, 14px base size, 16px for body text, 24px+ for headings
- **Layout Style**: Card-based design with clean spacing, top navigation with sidebar for larger screens
- **Icons**: Lucide React icons for consistency, mood emojis for emotional expression

### 4.2 Page Design Overview
| Page Name | Module Name | UI Elements |
|-----------|-------------|-------------|
| Authentication | Login/Signup Forms | Centered card layout, gradient background, social login buttons with brand colors |
| Dashboard | Quick Entry | Prominent card with large text area, floating mood selector, save button with success animation |
| Dashboard | Recent Entries | Grid/list toggle view, entry cards with mood indicators, hover effects for interactions |
| Timeline | Calendar View | Clean calendar grid, color-coded entry indicators, smooth month navigation |
| Timeline | Entry Feed | Infinite scroll list, entry cards with preview text, filter sidebar |
| Journal Entry | Rich Editor | Full-screen editor mode, toolbar with formatting options, live preview toggle |
| Analytics | Charts | Interactive Recharts components, filter controls, export buttons |
| Analytics | AI Summary | Highlighted summary card, expandable sections, refresh button |
| Profile | Settings | Form sections with clear labels, toggle switches, confirmation modals |

### 4.3 Responsiveness
Desktop-first design with mobile-adaptive breakpoints at 768px and 1024px. Touch-optimized interactions for mobile devices including larger tap targets, swipe gestures for timeline navigation, and collapsible sidebar navigation.
