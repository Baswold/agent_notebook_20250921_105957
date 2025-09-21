# Swift Migration Plan: Agentic Notebook to Native iOS/macOS

## 🎯 Overview

This document outlines the strategy for migrating the Agentic Notebook web application to native Apple platforms using SwiftUI, while preserving all core functionality and the intelligent AI features.

## 📱 Target Platforms

### Primary Targets
- **iOS 17+**: iPhone and iPad support
- **macOS 14+**: Native Mac app with optimized desktop experience
- **Universal App**: Single codebase supporting both platforms

### Future Considerations
- **watchOS**: Basic note viewing and voice input
- **visionOS**: Spatial computing interface for immersive note-taking

## 🏗️ Architecture Strategy

### Core Architecture Pattern
```
SwiftUI App
├── Views (SwiftUI)
├── ViewModels (ObservableObject)
├── Models (Codable, Identifiable)
├── Services (AI, Storage, Sync)
├── Utilities (Extensions, Helpers)
└── Resources (Assets, Sounds)
```

### Data Management
- **SwiftData**: Core Data replacement for local storage
- **CloudKit**: For cross-device sync (optional)
- **Local-First**: Maintain offline capability
- **Background Processing**: For AI suggestions

## 📊 Data Model Migration

### SwiftData Models

```swift
import SwiftData
import Foundation

@Model
class Note {
    @Attribute(.unique) var id: UUID
    var title: String
    var content: String
    var createdAt: Date
    var updatedAt: Date
    var parentId: UUID?
    
    @Relationship(deleteRule: .cascade) var suggestions: [AISuggestion]
    @Relationship(deleteRule: .cascade) var chatMessages: [ChatMessage]
    
    init(title: String = "", content: String = "") {
        self.id = UUID()
        self.title = title
        self.content = content
        self.createdAt = Date()
        self.updatedAt = Date()
        self.suggestions = []
        self.chatMessages = []
    }
}

@Model
class AISuggestion {
    @Attribute(.unique) var id: UUID
    var type: SuggestionType
    var content: String
    var accepted: Bool
    var createdAt: Date
    var noteId: UUID
    
    enum SuggestionType: String, CaseIterable, Codable {
        case research, planning, creative, clarify, expand
    }
    
    init(type: SuggestionType, content: String, noteId: UUID) {
        self.id = UUID()
        self.type = type
        self.content = content
        self.accepted = false
        self.createdAt = Date()
        self.noteId = noteId
    }
}

@Model
class ChatMessage {
    @Attribute(.unique) var id: UUID
    var role: MessageRole
    var content: String
    var timestamp: Date
    var noteId: UUID?
    
    enum MessageRole: String, CaseIterable, Codable {
        case user, ai
    }
    
    init(role: MessageRole, content: String, noteId: UUID? = nil) {
        self.id = UUID()
        self.role = role
        self.content = content
        self.timestamp = Date()
        self.noteId = noteId
    }
}

@Model
class AppSettings {
    var openaiApiKey: String?
    var anthropicApiKey: String?
    var autonomousMode: Bool
    var theme: AppTheme
    var imageGenEnabled: Bool
    var webSearchEnabled: Bool
    
    enum AppTheme: String, CaseIterable, Codable {
        case light, dark, auto
    }
    
    init() {
        self.autonomousMode = false
        self.theme = .auto
        self.imageGenEnabled = true
        self.webSearchEnabled = true
    }
}
```

## 🖼️ UI Architecture Migration

### Main App Structure

```swift
import SwiftUI
import SwiftData

@main
struct AgenticNotebookApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .modelContainer(for: [Note.self, AISuggestion.self, ChatMessage.self, AppSettings.self])
        
        #if os(macOS)
        Settings {
            SettingsView()
        }
        #endif
    }
}

struct ContentView: View {
    @Environment(\.modelContext) private var modelContext
    @Query private var notes: [Note]
    @StateObject private var appState = AppState()
    
    var body: some View {
        NavigationSplitView {
            SidebarView(notes: notes)
                .navigationSplitViewColumnWidth(min: 240, ideal: 280)
        } content: {
            if appState.showChat {
                ChatView()
            } else {
                NoteEditorView()
            }
        } detail: {
            if appState.showAIPanel && !appState.showChat {
                AIPanelView()
                    .navigationSplitViewColumnWidth(min: 300, ideal: 350)
            }
        }
        .environmentObject(appState)
    }
}
```

### Notion-like Sidebar

```swift
struct SidebarView: View {
    let notes: [Note]
    @EnvironmentObject var appState: AppState
    @Environment(\.modelContext) private var modelContext
    
    var body: some View {
        List {
            // Workspace header
            Section {
                HStack {
                    Image(systemName: "cube")
                        .foregroundColor(.blue)
                    Text("My workspace")
                        .font(.headline)
                    Spacer()
                    Button(action: { appState.showSettings = true }) {
                        Image(systemName: "gearshape")
                    }
                }
                .padding(.vertical, 8)
            }
            
            // Navigation
            Section("Workspaces") {
                NavigationLink(destination: HomeView()) {
                    Label("Home", systemImage: "house")
                }
                
                NavigationLink(destination: ChatView()) {
                    Label("Notion AI", systemImage: "brain.head.profile")
                }
                .background(appState.showChat ? Color.accentColor.opacity(0.1) : Color.clear)
                
                NavigationLink(destination: EmptyView()) {
                    Label("Inbox", systemImage: "tray")
                }
            }
            
            // Private notes
            Section("Private") {
                ForEach(notes) { note in
                    NoteRowView(note: note)
                }
                .onDelete(perform: deleteNotes)
                
                Button(action: createNote) {
                    Label("Add new", systemImage: "plus")
                        .foregroundColor(.secondary)
                }
            }
        }
        .listStyle(SidebarListStyle())
    }
    
    private func createNote() {
        let note = Note()
        modelContext.insert(note)
        appState.selectedNote = note
    }
    
    private func deleteNotes(offsets: IndexSet) {
        for index in offsets {
            modelContext.delete(notes[index])
        }
    }
}
```

### Rich Text Editor

```swift
struct NoteEditorView: View {
    @EnvironmentObject var appState: AppState
    @State private var title: String = ""
    @State private var content: String = ""
    
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                // Title editor
                TextField("Untitled", text: $title, axis: .vertical)
                    .font(.largeTitle.bold())
                    .textFieldStyle(.plain)
                    .onChange(of: title) { _, newValue in
                        appState.selectedNote?.title = newValue
                        appState.selectedNote?.updatedAt = Date()
                    }
                
                // Content editor with AI integration
                RichTextEditor(content: $content)
                    .onChange(of: content) { _, newValue in
                        appState.selectedNote?.content = newValue
                        appState.selectedNote?.updatedAt = Date()
                        
                        // Trigger AI processing if autonomous mode
                        if appState.settings.autonomousMode {
                            Task {
                                await processWithAI(content: newValue)
                            }
                        }
                    }
            }
            .padding()
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .navigationBarTrailing) {
                Button("AI", action: { appState.showAIPanel.toggle() })
            }
        }
    }
    
    private func processWithAI(content: String) async {
        // AI processing logic
    }
}

// Custom RichTextEditor using UITextView wrapper
struct RichTextEditor: UIViewRepresentable {
    @Binding var content: String
    
    func makeUIView(context: Context) -> UITextView {
        let textView = UITextView()
        textView.font = UIFont.systemFont(ofSize: 16)
        textView.delegate = context.coordinator
        return textView
    }
    
    func updateUIView(_ uiView: UITextView, context: Context) {
        uiView.text = content
    }
    
    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }
    
    class Coordinator: NSObject, UITextViewDelegate {
        let parent: RichTextEditor
        
        init(_ parent: RichTextEditor) {
            self.parent = parent
        }
        
        func textViewDidChange(_ textView: UITextView) {
            parent.content = textView.text
        }
    }
}
```

## 🤖 AI Integration

### AI Service Layer

```swift
import OpenAI

class AIService: ObservableObject {
    private var openAI: OpenAI?
    @Published var isProcessing = false
    
    func configure(apiKey: String) {
        self.openAI = OpenAI(apiToken: apiKey)
    }
    
    func generateSuggestions(for content: String) async -> [AISuggestion] {
        guard let openAI = openAI else { return [] }
        
        isProcessing = true
        defer { isProcessing = false }
        
        do {
            let contentType = detectContentType(content)
            let query = ChatQuery(
                messages: [
                    .system(content: getSystemPrompt(for: contentType)),
                    .user(content: content)
                ],
                model: .gpt4
            )
            
            let result = try await openAI.chats(query: query)
            return parseSuggestions(from: result, contentType: contentType)
        } catch {
            print("AI processing error: \(error)")
            return []
        }
    }
    
    private func detectContentType(_ content: String) -> AISuggestion.SuggestionType {
        let lowerContent = content.lowercased()
        
        if lowerContent.contains("plan") || lowerContent.contains("build") {
            return .planning
        } else if lowerContent.contains("story") || lowerContent.contains("creative") {
            return .creative
        } else if lowerContent.contains("research") || content.contains("?") {
            return .research
        } else {
            return .expand
        }
    }
    
    private func getSystemPrompt(for type: AISuggestion.SuggestionType) -> String {
        switch type {
        case .creative:
            return "Provide creative suggestions to enhance the narrative..."
        case .planning:
            return "Provide practical planning suggestions..."
        case .research:
            return "Provide research directions and sources..."
        default:
            return "Provide helpful suggestions to improve the content..."
        }
    }
}
```

## 📱 Platform-Specific Features

### iOS Features
- **Handoff**: Continue editing between iPhone and iPad
- **Spotlight Search**: Search through notes
- **Shortcuts Integration**: Siri shortcuts for quick note creation
- **Widget Support**: Quick note access from home screen
- **VoiceOver**: Full accessibility support
- **Haptic Feedback**: Subtle feedback for interactions

### macOS Features  
- **Menu Bar Integration**: Quick access from menu bar
- **Keyboard Shortcuts**: Full keyboard navigation
- **Multiple Windows**: Support for multiple note windows
- **Touch Bar**: Context-sensitive controls (legacy)
- **File Import/Export**: Drag & drop, file system integration

### Shared Features
- **Universal Clipboard**: Copy/paste between devices
- **iCloud Sync**: Automatic sync across devices (optional)
- **Offline Support**: Full functionality without internet
- **Background Processing**: AI suggestions while app is backgrounded

## 🔄 Migration Timeline

### Phase 1: Foundation (Weeks 1-2)
- [x] Set up SwiftUI project structure
- [x] Implement SwiftData models
- [x] Create basic navigation structure
- [x] Migrate core UI components

### Phase 2: Core Features (Weeks 3-4)  
- [ ] Implement note editor with rich text
- [ ] Add AI service integration
- [ ] Build suggestion system
- [ ] Create settings management

### Phase 3: Advanced Features (Weeks 5-6)
- [ ] Add chat interface
- [ ] Implement autonomous mode
- [ ] Voice input integration
- [ ] Image handling

### Phase 4: Platform Integration (Weeks 7-8)
- [ ] iOS-specific features (widgets, shortcuts)
- [ ] macOS-specific features (menu bar, keyboard)
- [ ] CloudKit sync implementation
- [ ] Background processing

### Phase 5: Polish & Launch (Weeks 9-10)
- [ ] Performance optimization
- [ ] Accessibility improvements
- [ ] App Store preparation
- [ ] Beta testing

## 💾 Data Migration Strategy

### Web to Native Migration
```swift
struct WebDataImporter {
    func importFromLocalStorage() -> [Note] {
        // Read localStorage data from web version
        // Convert JSON to SwiftData models
        // Handle schema differences
    }
}
```

### Backward Compatibility
- Export notes as JSON for web version compatibility
- Maintain shared API for cross-platform features
- Version migration handling for model changes

## 🧪 Testing Strategy

### Unit Tests
- Model validation and relationships
- AI service response parsing
- Data migration correctness
- Utility function behavior

### UI Tests
- Navigation flow testing
- Editor functionality
- AI suggestion acceptance
- Settings configuration

### Integration Tests
- AI service integration
- CloudKit sync functionality
- Background processing
- Cross-platform data sharing

## 📦 App Store Considerations

### App Store Optimization
- **Keywords**: AI, Note-taking, Productivity, Writing Assistant
- **Screenshots**: Show AI suggestions, clean interface, cross-device sync
- **Description**: Focus on intelligent AI assistance and seamless experience

### Privacy & Security
- **Privacy Manifest**: Declare data usage
- **API Key Storage**: Secure keychain storage
- **Network Usage**: Document AI API calls
- **Data Collection**: Minimal/none philosophy

### Monetization Strategy
- **Freemium Model**: Basic features free, AI features premium
- **Subscription Tiers**: 
  - Basic: 50 AI suggestions/month
  - Pro: Unlimited AI + advanced features
  - Team: Collaboration features

## 🚀 Future Enhancements

### Advanced AI Features
- **Offline AI**: Core ML models for basic suggestions
- **Custom Models**: Fine-tuned models for specific use cases
- **Multi-modal AI**: Image and voice processing
- **Collaboration AI**: Meeting summaries, shared brainstorming

### Platform Evolution
- **visionOS App**: Spatial computing interface
- **Apple Intelligence**: Integration with iOS 18+ AI features
- **App Intents**: Deep Shortcuts and Spotlight integration
- **Live Activities**: Real-time collaboration status

This migration plan provides a comprehensive roadmap for transforming the web-based Agentic Notebook into a powerful native Apple platform application while preserving all the intelligent AI capabilities and expanding platform-specific features.