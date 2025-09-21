# Agentic Notebook

A smart note-taking web application where AI autonomously helps develop and refine your ideas. The AI acts as an active collaborator, writing directly in the notebook alongside you rather than just providing sidebar suggestions.

## ✨ Key Features

### **🤖 AI as Living Co-Founder**
- **Autonomous Idea Development**: AI automatically researches, expands, and refines your ideas without waiting for prompts
- **Intelligent Content Analysis**: AI detects content type (business, creative, technical) and provides specialized assistance
- **Question Detection & Auto-Answering**: AI finds questions in your notes and automatically provides contextual answers
- **Proactive Enhancement**: AI identifies vague areas, incomplete thoughts, and suggests concrete improvements

### **💬 Collaborative Writing Experience**
- **Block-Based Conversation**: AI writes directly alongside you in conversational blocks
- **Real-time AI Collaboration**: AI responds contextually as you write, like a thinking partner
- **Voice Input**: Speak your ideas and AI will transcribe and enhance them
- **Seamless Integration**: AI contributions feel natural, not intrusive

### **🔧 Advanced AI Capabilities**
- **Specialized AI Behaviors**: 
  - **Business Mode**: Market analysis, revenue models, go-to-market strategies
  - **Creative Mode**: Character development, world-building, plot enhancement
  - **Technical Mode**: Architecture advice, implementation planning, best practices
  - **Research Mode**: Fact-checking, citations, knowledge expansion
- **Enhanced Slash Commands**: `/business`, `/creative`, `/research`, `/plan`, `/clarify`, `/expand`, `/analyze`, `/cleanup`
- **Autonomous Mode**: AI works continuously, analyzing and contributing without prompts

### **⚡ Smart Features**
- **Local Storage**: Notes persist automatically in browser
- **Dark Mode**: Elegant light/dark theme switching
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Real-time Processing**: Instant AI responses with graceful error handling

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- OpenAI API key (optional - the app works with simulated responses)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd agentic-notebook
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Copy the `.env.local` file and add your API keys:
   ```env
   # OpenAI Configuration
   NEXT_PUBLIC_OPENAI_API_KEY=your_openai_api_key_here
   
   # Or Anthropic (Alternative)
   NEXT_PUBLIC_ANTHROPIC_API_KEY=your_anthropic_api_key_here
   
   # Choose your provider
   NEXT_PUBLIC_DEFAULT_AI_PROVIDER=openai
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 How to Use

### Basic Note Taking
1. **Create a Note**: Click the + button in the left panel
2. **Start Writing**: Click in the editor and start typing your ideas
3. **AI Collaboration**: The AI will respond in its own blocks as you write

### Slash Commands
Type `/` in any text block to trigger specialized AI commands:
- `/research` - Deep research with citations and fact-checking
- `/expand` - Develop and extend your ideas creatively
- `/clarify` - Make vague concepts more specific and concrete
- `/plan` - Create detailed, actionable plans with milestones
- `/business` - Comprehensive business analysis and strategy
- `/creative` - Character development, world-building, storytelling
- `/analyze` - Deep analytical insights and strategic thinking
- `/cleanup` - Refine and improve content clarity and structure

### Autonomous Mode
1. **Toggle Autonomous Mode** in the top bar
2. **Write normally** - AI automatically analyzes and contributes after you pause
3. **Intelligent Processing** - AI detects content type and provides specialized assistance:
   - **Business ideas** → Market analysis, revenue models, go-to-market strategies
   - **Creative writing** → Character development, plot enhancement, world-building
   - **Technical concepts** → Architecture advice, implementation strategies
   - **Questions** → Automatic research and answers
   - **Vague ideas** → Clarifying questions and concrete suggestions
4. **Smart Timing** - AI waits 3 seconds after you stop typing, with rate limiting to avoid spam

### Voice Input
1. **Click the microphone icon** in the note header
2. **Speak your ideas** - AI transcribes in real-time
3. **Automatic enhancement** - AI processes voice input just like typed content
4. **Seamless integration** - Voice notes become regular blocks in your conversation

### Managing Notes
- **Switch Notes**: Click any note in the left panel
- **Edit Titles**: Click the title to rename notes
- **Auto-Save**: All changes save automatically to local storage

## 🏗️ Technical Architecture

### Tech Stack
- **Frontend**: Next.js 14 with App Router
- **Styling**: Tailwind CSS 
- **Language**: TypeScript
- **Icons**: Heroicons
- **AI APIs**: OpenAI GPT-4 / Anthropic Claude
- **Storage**: Browser localStorage

### Key Components
- `CollaborativeEditor`: Main editing interface with block-based writing
- `NotesPanel`: Note list and management
- `LifelinePanel`: AI insights timeline (sidebar feature)
- `TopBar`: Controls for autonomous mode and settings

## 🎨 UI/UX Design

### Layout
- **Left Panel**: Notes list (320px width)
- **Main Area**: Collaborative editor (flexible width)  
- **Right Panel**: AI lifeline insights (320px width)
- **Top Bar**: Mode toggles and controls

### Design Philosophy
- **Minimal and Clean**: Focus on the writing experience
- **Conversational**: AI blocks feel like a natural conversation
- **Non-intrusive**: AI enhances rather than interrupts
- **Responsive**: Adapts to different screen sizes

## 📝 Development

### Project Structure
```
src/
├── app/           # Next.js app router pages
├── components/    # React components
├── lib/          # Utilities and AI integration
├── types/        # TypeScript type definitions
└── styles/       # Global styles
```

### Key Files
- `src/app/page.tsx` - Main application logic
- `src/components/CollaborativeEditor.tsx` - Core editing experience
- `src/lib/ai.ts` - AI provider integration
- `src/lib/storage.ts` - Local storage management

## 🚧 Current Status

- **Real AI Integration**: Connected to Claude API for intelligent responses
- **Fully Autonomous**: AI acts as a true "living co-founder" that develops ideas without prompts
- **Advanced AI Behaviors**: Specialized modes for business, creative, technical, and research assistance
- **Voice-Enabled**: Complete voice input and transcription capability
- **Production Ready**: All features working with error handling and graceful fallbacks

## 🤝 Built with Next.js

This project was bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app) and uses Next.js 14 with the App Router.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.
