# DevJournal - Technical Architecture Document

## 1. Architecture Design

```mermaid
graph TD
  A[User Browser] --> B[Next.js Frontend Application]
  B --> C[Next.js API Routes]
  C --> D[Supabase Database]
  C --> E[OpenAI/Gemini API]
  C --> F[Supabase Auth]
  
  subgraph "Frontend Layer"
    B
  end
  
  subgraph "Backend Layer"
    C
  end
  
  subgraph "Data Layer"
    D
    F
  end
  
  subgraph "External Services"
    E
  end
```

## 2. Technology Description

* Frontend: Next.js\@14 + React\@18 + TailwindCSS\@3 + shadcn/ui + Recharts + Vite

* Backend: Next.js API Routes + Supabase SDK

* Database: Supabase (PostgreSQL)

* Authentication: Supabase Auth

* AI Integration: OpenAI API or Google Gemini API

* Deployment: Vercel (Frontend + API), Supabase (Database)

## 3. Route Definitions

| Route        | Purpose                                                        |
| ------------ | -------------------------------------------------------------- |
| /            | Landing page with app introduction and login/signup links      |
| /auth/login  | User authentication page with email/password and OAuth options |
| /auth/signup | User registration page with form validation                    |
| /dashboard   | Main dashboard with quick entry form and recent entries        |
| /timeline    | Timeline/calendar view of all journal entries                  |
| /entry/new   | Create new journal entry page with rich text editor            |
| /entry/\[id] | View and edit specific journal entry                           |
| /analytics   | Analytics dashboard with mood trends and AI summaries          |
| /profile     | User profile and settings management                           |
| /export      | Data export and sharing options                                |

## 4. API Definitions

### 4.1 Core API

**Authentication**

```
POST /api/auth/signup
```

Request:

| Param Name | Param Type | isRequired | Description                      |
| ---------- | ---------- | ---------- | -------------------------------- |
| email      | string     | true       | User email address               |
| password   | string     | true       | User password (min 8 characters) |
| name       | string     | true       | User display name                |

Response:

| Param Name | Param Type | Description                      |
| ---------- | ---------- | -------------------------------- |
| user       | object     | User object with id, email, name |
| session    | object     | Authentication session data      |

```
POST /api/auth/login
```

Request:

| Param Name | Param Type | isRequired | Description        |
| ---------- | ---------- | ---------- | ------------------ |
| email      | string     | true       | User email address |
| password   | string     | true       | User password      |

Response:

| Param Name | Param Type | Description                   |
| ---------- | ---------- | ----------------------------- |
| user       | object     | User object with profile data |
| session    | object     | Authentication session data   |

**Journal Entries**

```
POST /api/journal
```

Request:

| Param Name | Param Type | isRequired | Description                                     |
| ---------- | ---------- | ---------- | ----------------------------------------------- |
| title      | string     | true       | Entry title                                     |
| content    | string     | true       | Entry content (markdown)                        |
| mood       | string     | true       | Selected mood (happy, neutral, sad, frustrated) |
| tags       | array      | false      | Optional tags for categorization                |

Response:

| Param Name  | Param Type | Description             |
| ----------- | ---------- | ----------------------- |
| id          | string     | Unique entry identifier |
| created\_at | string     | ISO timestamp           |
| updated\_at | string     | ISO timestamp           |

```
GET /api/journal
```

Query Parameters:

| Param Name  | Param Type | isRequired | Description                               |
| ----------- | ---------- | ---------- | ----------------------------------------- |
| limit       | number     | false      | Number of entries to return (default: 20) |
| offset      | number     | false      | Pagination offset                         |
| start\_date | string     | false      | Filter entries from date (ISO format)     |
| end\_date   | string     | false      | Filter entries to date (ISO format)       |

Response:

| Param Name | Param Type | Description                    |
| ---------- | ---------- | ------------------------------ |
| entries    | array      | Array of journal entry objects |
| total      | number     | Total number of entries        |
| has\_more  | boolean    | Whether more entries exist     |

```
GET /api/journal/:id
```

Response:

| Param Name  | Param Type | Description           |
| ----------- | ---------- | --------------------- |
| id          | string     | Entry identifier      |
| title       | string     | Entry title           |
| content     | string     | Entry content         |
| mood        | string     | Entry mood            |
| tags        | array      | Entry tags            |
| created\_at | string     | Creation timestamp    |
| updated\_at | string     | Last update timestamp |

```
PUT /api/journal/:id
```

Request:

| Param Name | Param Type | isRequired | Description     |
| ---------- | ---------- | ---------- | --------------- |
| title      | string     | false      | Updated title   |
| content    | string     | false      | Updated content |
| mood       | string     | false      | Updated mood    |
| tags       | array      | false      | Updated tags    |

```
DELETE /api/journal/:id
```

Response:

| Param Name | Param Type | Description          |
| ---------- | ---------- | -------------------- |
| success    | boolean    | Deletion status      |
| message    | string     | Confirmation message |

**AI Summary**

```
GET /api/summary/weekly
```

Query Parameters:

| Param Name | Param Type | isRequired | Description                                             |
| ---------- | ---------- | ---------- | ------------------------------------------------------- |
| date       | string     | false      | Week ending date (ISO format, defaults to current week) |

Response:

| Param Name    | Param Type | Description                        |
| ------------- | ---------- | ---------------------------------- |
| summary       | string     | AI-generated weekly summary        |
| mood\_trend   | string     | Overall mood trend analysis        |
| highlights    | array      | Key highlights from the week       |
| blockers      | array      | Identified blockers and challenges |
| entry\_count  | number     | Number of entries in the period    |
| generated\_at | string     | Summary generation timestamp       |

**Analytics**

```
GET /api/analytics/mood-trends
```

Query Parameters:

| Param Name  | Param Type | isRequired | Description                              |
| ----------- | ---------- | ---------- | ---------------------------------------- |
| period      | string     | false      | Time period (week, month, quarter, year) |
| start\_date | string     | false      | Custom start date                        |
| end\_date   | string     | false      | Custom end date                          |

Response:

| Param Name       | Param Type | Description                                     |
| ---------------- | ---------- | ----------------------------------------------- |
| data             | array      | Array of mood data points with dates and values |
| average\_mood    | number     | Average mood score for period                   |
| trend\_direction | string     | Overall trend (improving, declining, stable)    |

## 5. Server Architecture Diagram

```mermaid
graph TD
  A[Next.js Frontend] --> B[API Route Handlers]
  B --> C[Authentication Middleware]
  C --> D[Business Logic Layer]
  D --> E[Supabase Client]
  E --> F[(Supabase Database)]
  D --> G[AI Service Layer]
  G --> H[OpenAI/Gemini API]
  
  subgraph "Next.js Application"
    A
    B
    C
    D
  end
  
  subgraph "External Services"
    F
    H
  end
```

## 6. Data Model

### 6.1 Data Model Definition

```mermaid
erDiagram
  USERS ||--o{ JOURNAL_ENTRIES : creates
  USERS ||--o{ AI_SUMMARIES : generates
  JOURNAL_ENTRIES ||--o{ ENTRY_TAGS : has
  TAGS ||--o{ ENTRY_TAGS : belongs_to
  
  USERS {
    uuid id PK
    string email UK
    string name
    string avatar_url
    jsonb preferences
    timestamp created_at
    timestamp updated_at
  }
  
  JOURNAL_ENTRIES {
    uuid id PK
    uuid user_id FK
    string title
    text content
    string mood
    date entry_date
    timestamp created_at
    timestamp updated_at
  }
  
  TAGS {
    uuid id PK
    string name UK
    string color
    timestamp created_at
  }
  
  ENTRY_TAGS {
    uuid id PK
    uuid entry_id FK
    uuid tag_id FK
    timestamp created_at
  }
  
  AI_SUMMARIES {
    uuid id PK
    uuid user_id FK
    text summary_content
    jsonb metadata
    date week_ending
    timestamp created_at
  }
```

### 6.2 Data Definition Language

**Users Table**

```sql
-- Create users table (handled by Supabase Auth)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  avatar_url TEXT,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Grant permissions
GRANT SELECT ON users TO anon;
GRANT ALL PRIVILEGES ON users TO authenticated;
```

**Journal Entries Table**

```sql
-- Create journal_entries table
CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  mood VARCHAR(20) NOT NULL CHECK (mood IN ('happy', 'neutral', 'sad', 'frustrated', 'excited', 'anxious')),
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_journal_entries_user_id ON journal_entries(user_id);
CREATE INDEX idx_journal_entries_entry_date ON journal_entries(entry_date DESC);
CREATE INDEX idx_journal_entries_mood ON journal_entries(mood);
CREATE INDEX idx_journal_entries_created_at ON journal_entries(created_at DESC);

-- Enable RLS
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own entries" ON journal_entries
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own entries" ON journal_entries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own entries" ON journal_entries
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own entries" ON journal_entries
  FOR DELETE USING (auth.uid() = user_id);

-- Grant permissions
GRANT SELECT ON journal_entries TO anon;
GRANT ALL PRIVILEGES ON journal_entries TO authenticated;
```

**Tags Table**

```sql
-- Create tags table
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) UNIQUE NOT NULL,
  color VARCHAR(7) DEFAULT '#6b7280',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index
CREATE INDEX idx_tags_name ON tags(name);

-- Enable RLS
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Tags are viewable by everyone" ON tags
  FOR SELECT TO authenticated USING (true);

-- Grant permissions
GRANT SELECT ON tags TO anon;
GRANT ALL PRIVILEGES ON tags TO authenticated;

-- Insert initial tags
INSERT INTO tags (name, color) VALUES
  ('coding', '#3b82f6'),
  ('debugging', '#ef4444'),
  ('learning', '#10b981'),
  ('project', '#8b5cf6'),
  ('meeting', '#f59e0b'),
  ('blocker', '#dc2626'),
  ('achievement', '#059669');
```

**Entry Tags Junction Table**

```sql
-- Create entry_tags junction table
CREATE TABLE entry_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(entry_id, tag_id)
);

-- Create indexes
CREATE INDEX idx_entry_tags_entry_id ON entry_tags(entry_id);
CREATE INDEX idx_entry_tags_tag_id ON entry_tags(tag_id);

-- Enable RLS
ALTER TABLE entry_tags ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own entry tags" ON entry_tags
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM journal_entries 
      WHERE journal_entries.id = entry_tags.entry_id 
      AND journal_entries.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage own entry tags" ON entry_tags
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM journal_entries 
      WHERE journal_entries.id = entry_tags.entry_id 
      AND journal_entries.user_id = auth.uid()
    )
  );

-- Grant permissions
GRANT SELECT ON entry_tags TO anon;
GRANT ALL PRIVILEGES ON entry_tags TO authenticated;
```

**AI Summaries Table**

```sql
-- Create ai_summaries table
CREATE TABLE ai_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  summary_content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  week_ending DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_ai_summaries_user_id ON ai_summaries(user_id);
CREATE INDEX idx_ai_summaries_week_ending ON ai_summaries(week_ending DESC);
CREATE UNIQUE INDEX idx_ai_summaries_user_week ON ai_summaries(user_id, week_ending);

-- Enable RLS
ALTER TABLE ai_summaries ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own summaries" ON ai_summaries
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own summaries" ON ai_summaries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Grant permissions
GRANT SELECT ON ai_summaries TO anon;
GRANT ALL PRIVILEGES ON ai_summaries TO authenticated;
```

