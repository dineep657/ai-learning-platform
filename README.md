# LearnAI — Full-Stack AI-Powered Learning Assistant

Transform any PDF into an interactive study guide with AI-generated summaries, quizzes, and flashcards.

## 🚀 Features

### 🔐 Authentication
- **Email/password signup and signin** using Supabase Auth
- **Protected routes** with automatic redirects
- **Session persistence** across page reloads
- **User profiles** with analytics

### 📊 Dashboard
- **Document management** with status tracking
- **Progress visualization** with completion percentages
- **Quiz scores** and performance metrics
- **Real-time updates** for processing documents
- **Activity timeline** showing recent uploads

### 📤 PDF Upload
- **Drag-and-drop interface** with visual feedback
- **Client-side validation** (PDF only, max 20MB)
- **Progress tracking** during upload and processing
- **Error handling** with retry options
- **File organization** by user folders

### 🤖 AI Processing Pipeline
After uploading PDF:

1. **Text extraction** using pdf.js (client-side)
2. **Content chunking** for optimal API usage
3. **Parallel AI generation**:
   - **📝 Summary** - Structured overview with title, key points, conclusion
   - **✏️ Quiz** - 5 MCQs with 4 options, correct answer, explanations
   - **🃏 Flashcards** - 8 Q&A pairs for active recall
4. **Smart caching** - Results stored to avoid repeated API calls
5. **Cost optimization** - Uses GPT-4o-mini (~$0.001-0.003 per document)

### 📚 Study Interface
**Tabbed study experience per document:**

- **📝 Summary Tab**
  - Structured key points with numbered lists
  - Overview and conclusion sections
  - Clean, readable formatting

- **✏️ Quiz Tab**
  - Interactive MCQ interface
  - Immediate feedback with explanations
  - Progress tracking and score calculation
  - Results saved to database

- **🃏 Flashcards Tab**
  - Flip card animation with 3D effects
  - Mark cards as "known" or "still learning"
  - Progress dots showing completion
  - Navigation between cards

### 📈 Progress Tracking & Analytics
- **Comprehensive user analytics** dashboard
- **Study streak calculation** (consecutive days)
- **Quiz performance metrics** (average, best score)
- **Document statistics** (total, completed, processing)
- **Activity timeline** with recent uploads
- **Learning progress visualization**

### 🎨 Modern UI/UX
- **Responsive design** works on all devices
- **Modern aesthetics** (Notion/Duolingo style)
- **Smooth animations** and micro-interactions
- **Loading states** and progress indicators
- **Error boundaries** for graceful failure handling
- **Glass morphism effects** and gradients
- **Dark/light mode ready** architecture

## 🛠 Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18 + Vite + Tailwind CSS    |
| Backend    | Supabase (Auth, Postgres, Storage)|
| AI         | OpenAI GPT-4o-mini                |
| PDF Parse  | pdf.js (client-side)               |
| Deployment | Vercel/Netlify ready              |

## 📁 Project Structure

```
src/
├── components/
│   ├── auth/
│   │   └── ProtectedRoute.jsx      # Auth guard for private routes
│   ├── dashboard/
│   │   └── DocumentCard.jsx        # PDF card with score + status
│   ├── layout/
│   │   └── AppLayout.jsx           # Sidebar + main shell
│   ├── study/
│   │   ├── SummaryTab.jsx          # Structured AI summary
│   │   ├── QuizTab.jsx             # Interactive MCQ quiz
│   │   └── FlashcardsTab.jsx       # Flip card study mode
│   ├── ui/
│   │   └── index.jsx               # Button, Card, Spinner, Badge, etc.
│   └── ErrorBoundary.jsx           # React error boundary
├── pages/
│   ├── LoginPage.jsx               # Email/password auth
│   ├── DashboardPage.jsx           # Document list + stats
│   ├── UploadPage.jsx              # Drag-drop upload + progress
│   ├── StudyPage.jsx               # Tabbed study interface
│   └── ProfilePage.jsx            # Progress tracking + analytics
├── services/
│   ├── documents.js                # All Supabase DB + Storage operations
│   ├── openai.js                   # GPT-4o-mini summary/quiz/flashcard generation
│   └── analytics.js                # User progress tracking
├── supabase/
│   ├── client.js                   # Supabase singleton client
│   └── AuthContext.jsx             # React auth context + hooks
├── utils/
│   └── pdfExtractor.js             # Client-side PDF text extraction
├── App.jsx                         # Router setup
├── main.jsx                        # Entry point
└── index.css                       # Tailwind + custom animations
```

## 🗄 Database Schema

```
documents          → one row per uploaded PDF
  id, user_id, name, storage_path, status, progress, created_at

ai_content         → AI results cached per document
  id, document_id, summary (JSON), quiz (JSON), flashcards (JSON)

quiz_scores        → one row per user per document
  id, document_id, user_id, score, total, completed_at

user_activity      → user activity tracking
  id, user_id, activity_type, document_id, created_at
```

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone <your-repo>
cd learnai
npm install
```

### 2. Environment Variables
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Supabase Setup
1. Create project at [app.supabase.com](https://app.supabase.com)
2. Run SQL from `SETUP_GUIDE.md` in SQL Editor
3. Get Project URL and anon key from Settings → API
4. Configure auth settings (disable email confirmation for dev)

### 4. OpenAI Setup
1. Get API key from [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Ensure billing is enabled

### 5. Run Development Server
```bash
npm run dev
```
Visit `http://localhost:5173`

## 🔧 Configuration

### Environment Variables
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_OPENAI_API_KEY=sk-your-openai-key
```

### Supabase Setup
- Run the complete SQL schema from `SETUP_GUIDE.md`
- Create `pdfs` storage bucket
- Configure RLS policies for security
- Set up authentication providers

## 📱 Features Deep Dive

### AI Processing
- **Smart text chunking** to optimize token usage
- **Parallel processing** for faster results
- **Structured prompts** for consistent output
- **JSON parsing** with fallback handling
- **Cost optimization** using GPT-4o-mini

### User Experience
- **Progressive enhancement** - works without JS
- **Optimistic UI updates** for perceived performance
- **Graceful degradation** for errors
- **Accessibility** - semantic HTML, ARIA labels
- **Performance** - lazy loading, code splitting

### Security
- **Row-level security** on all database tables
- **User data isolation** - each user sees only their data
- **Input validation** - file types, sizes, content
- **XSS protection** - React's built-in safeguards
- **CSRF protection** - Supabase handles automatically

## 🚀 Deployment

### Vercel (Recommended)
```bash
npm run build
# Deploy dist/ to Vercel
# Add environment variables in Vercel dashboard
```

### Netlify
```bash
npm run build
# Deploy dist/ folder
# Set publish directory to dist
```

## 🔒 Security Features

- **Row-Level Security (RLS)** on all tables
- **User data isolation** - complete separation
- **Secure file storage** with user folders
- **Input validation** and sanitization
- **Error boundaries** for graceful failures
- **Environment variable protection**

## 📊 Analytics & Monitoring

Built-in analytics track:
- Document upload frequency
- Quiz completion rates
- Study session duration
- Learning progress over time
- User engagement metrics

## 🛠 Development

### Adding New Features
1. Create new page in `pages/`
2. Add route in `App.jsx`
3. Add service functions in `services/`
4. Update database schema if needed
5. Add UI components to `components/ui/`

### Code Quality
- **Modular architecture** - separation of concerns
- **Reusable components** - DRY principle
- **Error handling** - try/catch with user feedback
- **Loading states** - always show feedback
- **Type safety** - prop validation, consistent patterns

## 🐛 Troubleshooting

| Issue | Solution |
|--------|-----------|
| `Missing env vars` | Check `.env` file and restart dev server |
| `Email rate limit` | Wait 1-2 hours or disable email confirmation |
| `PDF extraction fails` | Ensure PDF has selectable text |
| `OpenAI 429 error` | Check API credits and rate limits |
| `Storage upload fails` | Verify bucket exists and RLS policies |
| `Quiz score not saving` | Check `quiz_scores` table and RLS |

## 💰 Cost Estimates

**AI Processing (per document):**
- ~5,000 input tokens + ~1,000 output tokens
- **Cost: $0.001–0.003 per document**
- Very cost-effective for personal/small-team use

**Supabase (free tier):**
- 500MB database storage
- 1GB file storage
- 50,000 monthly active users
- 2GB bandwidth

## 📄 License

MIT License - Free for personal and commercial use.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📞 Support

- 📖 Check `SETUP_GUIDE.md` for detailed setup
- 🔍 Review browser console for errors
- ✅ Verify environment variables
- 🗄 Ensure Supabase schema is applied correctly

---

**Built with ❤️ using React, Supabase, and OpenAI**
