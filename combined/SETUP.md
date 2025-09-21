# Quick Setup Guide

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Configure AI
1. Open http://localhost:5173 in your browser
2. Click the Settings gear icon
3. Add your OpenAI API key (required for AI features)
4. Optionally configure other settings

## 🔑 API Keys

### OpenAI
1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy and paste into settings

### Anthropic (Optional)
1. Go to https://console.anthropic.com/
2. Create an API key
3. Add to settings for Claude integration

## ✨ First Steps

1. **Create your first note** - Click "Add new" in the sidebar
2. **Try AI suggestions** - Toggle autonomous mode in settings
3. **Use chat mode** - Click "Notion AI" in the sidebar
4. **Explore features** - Check out the AI panel for contextual suggestions

## 🎯 Key Features to Try

- Type questions in your notes - AI will research answers
- Enable autonomous mode for automatic suggestions  
- Use the chat interface for conversations with your documents
- Switch between light and dark themes
- All data is stored locally in your browser

## 🔧 Troubleshooting

### CORS Errors
Run from a local server, not file:// - `npm run dev` handles this automatically

### AI Not Working
- Check that OpenAI API key is correctly entered
- Verify API key has credits/billing enabled
- Check browser console for error messages

### Performance
- Clear browser storage if app feels slow
- Refresh page to reset state
- Check browser dev tools for memory usage

## 📱 Mobile Experience

The app is responsive and works on tablets, but is optimized for desktop use. The mobile experience can be improved in future versions.

Happy note-taking! 🎉