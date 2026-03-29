# LearnAI - Complete Setup Guide

## 🎯 Overview

LearnAI is a full-stack AI-powered learning assistant that transforms PDF documents into interactive study guides with AI-generated summaries, quizzes, and flashcards.

## 🛠 Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Supabase (Authentication, Database, Storage)
- **AI**: OpenAI GPT-4o-mini
- **PDF Processing**: pdf.js (client-side)

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- OpenAI API key
- Supabase account

## 🚀 Quick Setup

### 1. Clone & Install

```bash
git clone <your-repo>
cd learnai
npm install
```

### 2. Environment Variables

Create `.env` file:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# OpenAI Configuration  
VITE_OPENAI_API_KEY=sk-your-openai-key
```

### 3. Supabase Setup

1. **Create Project**: Go to [app.supabase.com](https://app.supabase.com) and create a new project

2. **Database Schema**: Run this SQL in Supabase Dashboard → SQL Editor:

```sql
-- Documents table
create table if not exists documents (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  storage_path  text not null,
  page_count    int default 0,
  status        text not null default 'processing',
  progress      int default 0,
  created_at    timestamptz default now()
);

-- AI content table
create table if not exists ai_content (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references documents(id) on delete cascade,
  summary       text,
  quiz          text,
  flashcards    text,
  generated_at  timestamptz default now()
);

-- Quiz scores table
create table if not exists quiz_scores (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references documents(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  score         int not null,
  total         int not null,
  completed_at  timestamptz default now(),
  unique (document_id, user_id)
);

-- User activity tracking (optional)
create table if not exists user_activity (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  activity_type text not null,
  document_id   uuid references documents(id) on delete cascade,
  created_at    timestamptz default now()
);

-- Enable Row Level Security
alter table documents enable row level security;
alter table ai_content enable row level security;
alter table quiz_scores enable row level security;
alter table user_activity enable row level security;

-- RLS Policies
create policy "users own their documents" on documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users can read their ai content" on ai_content
  for select using (
    exists (
      select 1 from documents d
      where d.id = ai_content.document_id and d.user_id = auth.uid()
    )
  );

create policy "users can insert their ai content" on ai_content
  for insert with check (
    exists (
      select 1 from documents d
      where d.id = ai_content.document_id and d.user_id = auth.uid()
    )
  );

create policy "users own their quiz scores" on quiz_scores
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users can track their activity" on user_activity
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage Bucket
insert into storage.buckets (id, name, public)
  values ('pdfs', 'pdfs', false)
  on conflict do nothing;

-- Storage RLS Policies
create policy "users can upload to own folder" on storage.objects
  for insert with check (
    bucket_id = 'pdfs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users can read own files" on storage.objects
  for select using (
    bucket_id = 'pdfs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users can delete own files" on storage.objects
  for delete using (
    bucket_id = 'pdfs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Performance Indexes
create index if not exists idx_documents_user_id on documents(user_id);
create index if not exists idx_ai_content_document_id on ai_content(document_id);
create index if not exists idx_quiz_scores_document_id on quiz_scores(document_id);
create index if not exists idx_quiz_scores_user_id on quiz_scores(user_id);
create index if not exists idx_user_activity_user_id on user_activity(user_id);
```

3. **Authentication Settings**:
   - Go to Authentication → Settings
   - Disable "Enable email confirmations" for development
   - Or configure SMTP for production

4. **Get Credentials**:
   - Project Settings → API
   - Copy Project URL and anon public key

### 4. OpenAI Setup

1. Get API key from [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Ensure billing is enabled
3. Add key to `.env` file

### 5. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5173`

## 📁 Project Structure

```
src/
├── components/
│   ├── auth/
│   │   └── ProtectedRoute.jsx      # Auth guard
│   ├── dashboard/
│   │   └── DocumentCard.jsx        # PDF card component
│   ├── layout/
│   │   └── AppLayout.jsx           # Main layout with sidebar
│   ├── study/
│   │   ├── SummaryTab.jsx          # Summary display
│   │   ├── QuizTab.jsx             # Interactive quiz
│   │   └── FlashcardsTab.jsx       # Flip card study
│   ├── ui/
│   │   └── index.jsx               # Reusable UI components
│   └── ErrorBoundary.jsx           # Error handling
├── pages/
│   ├── LoginPage.jsx               # Authentication
│   ├── DashboardPage.jsx           # Document management
│   ├── UploadPage.jsx              # PDF upload
│   ├── StudyPage.jsx               # Study interface
│   └── ProfilePage.jsx            # Progress tracking
├── services/
│   ├── documents.js                # Supabase operations
│   ├── openai.js                  # OpenAI API calls
│   └── analytics.js               # User analytics
├── supabase/
│   ├── client.js                  # Supabase client
│   └── AuthContext.jsx            # React auth context
├── utils/
│   └── pdfExtractor.js            # PDF text extraction
├── App.jsx                         # Router setup
├── main.jsx                        # App entry point
└── index.css                       # Global styles
```

## 🔧 Features

### Authentication
- Email/password signup and signin
- Protected routes with redirects
- Session persistence
- User profile management

### Document Management
- Drag-and-drop PDF upload
- Client-side text extraction
- Progress tracking during processing
- File validation and error handling

### AI Processing
- **Summary Generation**: Structured overview with key points
- **Quiz Creation**: 5 MCQs with explanations
- **Flashcard Generation**: 8 Q&A pairs
- **Parallel Processing**: All content generated simultaneously
- **Caching**: Results stored to avoid repeated API calls

### Study Interface
- **Summary Tab**: Organized key points and conclusions
- **Quiz Tab**: Interactive MCQ with immediate feedback
- **Flashcards Tab**: Flip card UI with progress tracking
- **Score Saving**: Quiz results stored in database

### Progress Tracking
- Document statistics
- Quiz performance analytics
- Study streak calculation
- Activity timeline
- Learning progress visualization

## 🎨 UI/UX Features

- Modern, responsive design
- Smooth animations and transitions
- Loading states and error handling
- Progress indicators
- Micro-interactions
- Dark/light mode ready (with CSS variables)

## 🚀 Deployment

### Vercel (Recommended)

```bash
npm run build
# Deploy dist/ folder to Vercel
```

Add environment variables in Vercel dashboard:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` 
- `VITE_OPENAI_API_KEY`

### Netlify

```bash
npm run build
# Deploy dist/ folder to Netlify
```

## 🔒 Security Features

- Row-level security (RLS) on all tables
- User data isolation
- Secure file storage with user folders
- Input validation and sanitization
- Error boundary for graceful failure handling

## 📊 Analytics & Monitoring

- User activity tracking
- Document processing metrics
- Quiz performance analytics
- Study streak calculation
- Progress over time visualization

## 🛠 Development

### Adding New Features

1. **New Pages**: Add route in `App.jsx` and create component in `pages/`
2. **API Calls**: Add functions in `services/`
3. **UI Components**: Add to `components/ui/index.jsx`
4. **Database Changes**: Update schema and RLS policies

### Environment Variables

- Development: `.env.local`
- Production: Set in hosting platform

## 🔧 Troubleshooting

### Common Issues

1. **"Missing environment variables"**
   - Check `.env` file exists and has correct variable names
   - Restart development server after changes

2. **"Email rate limit exceeded"**
   - Wait 1-2 hours or use different email
   - Disable email confirmation in Supabase settings

3. **"PDF text extraction fails"**
   - Ensure PDF has selectable text (not scanned image)
   - Check file size is under 20MB

4. **"OpenAI API errors"**
   - Verify API key is valid and has credits
   - Check rate limits and billing status

5. **"Storage upload fails"**
   - Ensure `pdfs` bucket exists
   - Check RLS policies are applied

### Performance Optimization

- AI results cached in database
- Client-side PDF processing
- Lazy loading of components
- Optimized bundle size with Vite

## 📄 License

MIT License - feel free to use for personal or commercial projects.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes with tests
4. Submit pull request

## 📞 Support

For issues and questions:
- Check this guide first
- Review error logs in browser console
- Verify environment variables
- Ensure Supabase schema is correctly applied
