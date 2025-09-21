# Agentic Notebook - Combined Edition

A powerful AI-powered note-taking application that combines the best features from multiple implementations, designed with a Notion-like interface and intelligent contextual AI assistance.

## 🌟 Key Features

### ✨ **Intelligent AI Assistant**
- **Contextual Understanding**: AI analyzes content type (creative, planning, research, analytical) and provides appropriate suggestions
- **Anti-Template System**: Avoids generic responses like "add counterarguments" unless contextually appropriate
- **Autonomous Mode**: AI works in the background, analyzing your writing and providing suggestions
- **Smart Timing**: Proper delays for AI processing, avoiding immediate responses to partial input

### 💬 **Notion-Like Interface**
- **Clean Sidebar**: Workspace navigation with notes organization
- **AI Chat Interface**: Dedicated chat mode for conversations with your documents
- **Contextual AI Panel**: Side panel showing relevant suggestions and research
- **Beautiful Typography**: Clean, readable fonts and spacing

### 📝 **Advanced Note Taking**
- **Auto-save**: Notes are automatically saved as you type
- **Local Storage**: All data persists in your browser
- **Question Detection**: AI automatically finds and researches questions in your notes
- **Content Analysis**: Smart detection of vague areas that need clarification

### 🎨 **Modern UI/UX**
- **Light/Dark Mode**: Automatic theme switching
- **Responsive Design**: Works on desktop and tablet
- **Smooth Animations**: Subtle transitions and loading states
- **Progressive Disclosure**: Features appear when needed

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone or download this project
cd combined

# Install dependencies
npm install

# Start development server
npm run dev
```

Open http://localhost:5173 to view the application.

### Configuration

1. Click the Settings icon in the sidebar or top bar
2. Add your OpenAI API key (required for AI features)
3. Optionally add Anthropic API key for Claude integration
4. Configure autonomous mode and other features

## 📋 Architecture

### Best Features Combined

This version combines the best aspects from 4 different implementations:

- **From Claude_code**: Next.js architecture patterns and markdown support
- **From Codex**: Local-first approach with encrypted storage and autonomous mode
- **From Manus**: Advanced AI features and voice integration concepts
- **From Replit**: Full-stack architecture patterns and component structure

### Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS with CSS variables
- **State Management**: Zustand with persistence
- **AI Integration**: OpenAI GPT-4 with contextual understanding
- **Icons**: Lucide React
- **UI Components**: Radix UI primitives

### Critical AI Improvements

Based on the critical AI problems analysis, this version addresses:

1. **Contextual Understanding Failure**: 
   - Proper content type detection (creative vs analytical vs planning)
   - Context-appropriate responses instead of generic templates
   
2. **Timing Issues**: 
   - Debounced processing with proper delays
   - No immediate triggers on partial hashtag comments
   
3. **Quality Control**:
   - Anti-template filtering system
   - Response validation for relevance

## 📁 Project Structure

```
combined/
├── src/
│   ├── components/          # React components
│   │   ├── Sidebar.tsx     # Notion-like sidebar
│   │   ├── MainContent.tsx # Note editor
│   │   ├── ChatInterface.tsx # AI chat
│   │   ├── AIPanel.tsx     # Suggestions panel
│   │   └── SettingsDialog.tsx # Settings modal
│   ├── lib/
│   │   ├── store.ts        # Zustand state management
│   │   ├── ai.ts          # AI processing with context awareness
│   │   └── utils.ts       # Utility functions
│   └── App.tsx            # Main app component
├── package.json
└── README.md
```

## 🎯 Features Roadmap

### ✅ Completed
- [x] Notion-like UI with sidebar navigation
- [x] AI chat interface matching Notion AI
- [x] Contextual AI suggestions panel
- [x] Smart content type detection
- [x] Autonomous mode with proper timing
- [x] Settings system with API key management
- [x] Local storage persistence

### 🚧 In Progress
- [ ] Image generation API integration
- [ ] Enhanced web search capabilities
- [ ] Rich media embedding (images, links)
- [ ] Voice input integration

### 📋 Planned
- [ ] Tiptap rich text editor (following the detailed blueprint)
- [ ] Collaborative editing with Yjs
- [ ] Block-based editor with slash commands
- [ ] File upload and image handling
- [ ] Export functionality
- [ ] Mobile app (Swift/React Native)

## 🔒 Privacy & Security

- **Local First**: All data stored locally in browser
- **API Key Encryption**: Keys encrypted before storage (planned)
- **No Data Collection**: No telemetry or analytics
- **Open Source**: Full transparency

## 🛠️ Development

### Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production  
npm run preview  # Preview production build
npm run check    # TypeScript type checking
```

### Environment Variables

Create a `.env.local` file:

```env
VITE_OPENAI_API_KEY=your_openai_key_here
VITE_ANTHROPIC_API_KEY=your_anthropic_key_here
```

## 📱 Mobile App Migration Plan

See [SWIFT_MIGRATION_PLAN.md](SWIFT_MIGRATION_PLAN.md) for detailed plans to convert this to a native iOS/macOS app using SwiftUI.

## 🤝 Contributing

This project combines learnings from multiple implementations. Contributions welcome for:

- Enhanced AI contextual understanding
- Rich text editing improvements  
- Mobile responsiveness
- Performance optimizations
- New AI provider integrations

## 📄 License

MIT License - Feel free to use for personal or commercial projects.

## 🙏 Acknowledgments

- Notion for UI/UX inspiration
- OpenAI for powerful AI capabilities
- Multiple implementation attempts that provided insights
- The detailed Notion-like app blueprint that guided architecture decisions