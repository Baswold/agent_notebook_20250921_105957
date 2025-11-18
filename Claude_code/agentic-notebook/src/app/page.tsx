'use client';

import { useState, useEffect, useRef } from 'react';
import { Note, SlashCommand, AISettings, DEFAULT_AI_SETTINGS, DisplaySettings, DEFAULT_DISPLAY_SETTINGS } from '@/types';
import { storage } from '@/lib/storage';
import { createNote, generateId, detectContentTopic, isAnalyticalContent, simpleContextualAnalysis, generateLinkSuggestions, detectAndLinkify } from '@/lib/utils';

import Layout from '@/components/Layout';
import TopBar from '@/components/TopBar';
import NotesPanel from '@/components/NotesPanel';
import SharedDocumentEditor from '@/components/SharedDocumentEditor';
import LifelinePanel from '@/components/LifelinePanel';
import CommandPalette from '@/components/CommandPalette';

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [autonomousMode, setAutonomousMode] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiSettings, setAISettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(DEFAULT_DISPLAY_SETTINGS);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const savedNotes = storage.getNotes();
    setNotes(savedNotes);
    
    if (savedNotes.length > 0 && !activeNoteId) {
      setActiveNoteId(savedNotes[0].id);
    }
  }, [activeNoteId]);

  // Load persisted UI prefs and AI settings
  useEffect(() => {
    try {
      const sb = localStorage.getItem('sidebarCollapsed');
      if (sb !== null) setSidebarCollapsed(sb === 'true');
      const ai = localStorage.getItem('aiPanelOpen');
      if (ai !== null) setAiPanelOpen(ai === 'true');

      // Load AI settings
      const savedSettings = localStorage.getItem('aiSettings');
      if (savedSettings) {
        const parsedSettings = JSON.parse(savedSettings);
        setAISettings(parsedSettings);
        setAutonomousMode(parsedSettings.autonomous);
      } else {
        // Migrate legacy autonomous mode setting
        const am = localStorage.getItem('autonomousMode');
        if (am !== null) {
          const isAutonomous = am === 'true';
          setAutonomousMode(isAutonomous);
          setAISettings(prev => ({ ...prev, autonomous: isAutonomous }));
        }
      }

      // Load display settings
      const savedDisplaySettings = localStorage.getItem('displaySettings');
      if (savedDisplaySettings) {
        const parsedDisplaySettings = JSON.parse(savedDisplaySettings);
        setDisplaySettings(parsedDisplaySettings);
      }
    } catch {}
  }, []);

  const activeNote = notes.find(note => note.id === activeNoteId) || null;

  const handleCreateNote = () => {
    const newNote = createNote();
    const updatedNotes = [newNote, ...notes];
    setNotes(updatedNotes);
    storage.saveNote(newNote);
    setActiveNoteId(newNote.id);
  };

  const handleSelectNote = (noteId: string) => {
    setActiveNoteId(noteId);
  };

  const handleUpdateNote = (updatedNote: Note) => {
    const updatedNotes = notes.map(note => 
      note.id === updatedNote.id ? updatedNote : note
    );
    setNotes(updatedNotes);
    storage.saveNote(updatedNote);
  };

  const handleDeleteNote = (noteId: string) => {
    const updatedNotes = notes.filter(note => note.id !== noteId);
    setNotes(updatedNotes);
    storage.deleteNote(noteId);
    
    if (activeNoteId === noteId) {
      setActiveNoteId(updatedNotes.length > 0 ? updatedNotes[0].id : null);
    }
  };

  const handleSlashCommand = async (command: SlashCommand, note: Note) => {
    setIsProcessing(true);
    
    try {
      let aiResponse: string;
      
      // Try to use real AI first, fallback to simulation
      try {
        const { AIProcessor } = await import('@/lib/ai');
        // Force Claude (Anthropic) for analysis pass
        const aiProcessor = new AIProcessor('anthropic');
        const lifelineEntry = await aiProcessor.executeCommand(command, note);
        aiResponse = lifelineEntry.content;
      } catch (aiError) {
        console.log('Using simulated AI response:', aiError);
        aiResponse = await simulateAIResponse(command, note);
      }
      
      // Add AI response directly to the document content
      const newContent = note.content + '\n\n' + aiResponse;
      const aiSegment = {
        id: generateId(),
        type: 'ai' as const,
        text: aiResponse,
        startIndex: note.content.length + 2,
        endIndex: newContent.length,
      };
      
      const updatedNote = {
        ...note,
        content: newContent,
        segments: [...(note.segments || []), aiSegment],
        updatedAt: new Date(),
      };
      
      handleUpdateNote(updatedNote);
    } catch (error) {
      console.error('AI processing failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const simulateAIResponse = async (command: SlashCommand, note: Note): Promise<string> => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const userContent = note.content;

    switch (command) {
      case 'research':
        return `Based on your notes about "${userContent.substring(0, 50)}...", here are some key research insights:\n\n• This topic relates to several emerging trends in the field\n• Recent studies suggest new approaches to this problem\n• Consider exploring the connection to related methodologies\n\nWould you like me to dive deeper into any of these areas?`;
      
      case 'expand':
        return `Expanding on your ideas:\n\n• Your concept about "${userContent.substring(0, 30)}..." could lead to interesting applications in:\n  - Digital transformation projects\n  - User experience design\n  - Process optimization\n\n• This might also connect to emerging patterns in how teams collaborate\n• Consider the broader implications for scalability`;
      
      case 'clarify':
        return `Let me help clarify these concepts:\n\n• The main idea seems to center around "${userContent.substring(0, 40)}..."\n• This could benefit from more specific examples\n• Consider defining the key terms more precisely\n• What specific outcomes are you hoping to achieve?\n\nI can help you develop more concrete definitions if you'd like.`;
      
      case 'plan':
        return `Here's a structured approach to your ideas:\n\n**Phase 1: Foundation**\n• Define core objectives\n• Gather initial requirements\n• Identify key stakeholders\n\n**Phase 2: Development**\n• Create detailed specifications\n• Build initial prototype\n• Test and iterate\n\n**Phase 3: Implementation**\n• Roll out gradually\n• Monitor progress\n• Refine based on feedback\n\nWhat aspect would you like to focus on first?`;
      
      case 'business':
        return `**Business Analysis for "${userContent.substring(0, 40)}..."**\n\n**Market Opportunity:**\n• Target market: Small to medium businesses in relevant sector\n• Pain points: Current solutions are expensive/complex/inadequate\n• Market size: Estimated $X billion addressable market\n\n**Revenue Model:**\n• SaaS subscription: $29-99/month per user\n• Freemium model with premium features\n• Transaction fees: 2-3% on processed volume\n\n**Go-to-Market Strategy:**\n• Direct sales to early adopters\n• Content marketing and SEO\n• Partnership with complementary services\n• Industry conference presence\n\n**Key Risks & Mitigation:**\n• Competition: Differentiate with unique features\n• Customer acquisition: Focus on proven channels\n• Technical execution: MVP approach with iterative development\n\nNext steps: Validate with 10 potential customers, build MVP, secure initial funding.`;

      case 'creative':
        return `**Creative Development for "${userContent.substring(0, 40)}..."**\n\n**Character Development:**\n• Protagonist: Complex motivations, clear goals, realistic flaws\n• Supporting cast: Diverse perspectives, meaningful relationships\n• Character arcs: Growth, transformation, conflict resolution\n\n**World Building:**\n• Setting details: Rich sensory descriptions, cultural context\n• Rules and logic: Consistent internal logic, believable constraints\n• Atmosphere: Mood, tone, emotional undertones\n\n**Story Structure:**\n• Opening hook: Compelling inciting incident\n• Rising action: Escalating conflicts and stakes\n• Climax: Emotional and dramatic peak\n• Resolution: Satisfying conclusion, character growth\n\n**Themes & Depth:**\n• Universal themes: Love, loss, redemption, identity\n• Symbolic elements: Metaphors, allegories, deeper meanings\n• Emotional resonance: Authentic human experiences\n\nWhat aspect of your story needs the most development right now?`;

      case 'analyze':
        return `**Deep Analysis of "${userContent.substring(0, 40)}..."**\n\n**Core Components:**\n• Primary elements: [Key components identified]\n• Relationships: How elements interconnect and influence each other\n• Dependencies: Critical success factors and bottlenecks\n• Assumptions: Underlying premises that need validation\n\n**Strategic Assessment:**\n• Strengths: Competitive advantages and unique value propositions\n• Weaknesses: Areas needing improvement or additional resources\n• Opportunities: Market gaps, emerging trends, growth potential\n• Threats: Competition, market changes, execution risks\n\n**Impact Analysis:**\n• Short-term implications: Immediate effects and quick wins\n• Long-term consequences: Sustainable competitive advantages\n• Stakeholder effects: Impact on customers, partners, team\n• Resource requirements: Time, money, expertise needed\n\n**Recommendations:**\n• Priority actions: Most important next steps\n• Success metrics: How to measure progress and outcomes\n• Risk mitigation: Strategies to address potential problems\n• Timeline: Realistic milestones and deadlines\n\nWhich area needs deeper investigation?`;

      case 'cleanup':
        return `**Refined & Improved Version:**\n\n[Your content has been restructured for clarity and impact]\n\n**Key Improvements Made:**\n• Eliminated redundant phrases and unclear statements\n• Organized information in logical flow\n• Added specific examples where concepts were vague\n• Strengthened transitions between ideas\n• Converted passive voice to active where appropriate\n\n**Remaining Questions for You:**\n• [Specific areas that need your input]\n• [Clarifications needed on technical details]\n• [Decisions required on direction/scope]\n\n**Suggested Next Steps:**\n1. Review the refined version above\n2. Address any remaining open questions\n3. Validate assumptions with stakeholders\n4. Create action items with deadlines\n\nWould you like me to focus on any particular section for further refinement?`;
      
      default:
        return `I can help you with "${userContent.substring(0, 50)}...". What specific aspect would you like me to focus on? I can research, expand, clarify, plan, analyze business potential, develop creative elements, or clean up content.`;
    }
  };

  // Handle AI settings changes
  const handleSettingsChange = (newSettings: AISettings) => {
    setAISettings(newSettings);
    setAutonomousMode(newSettings.autonomous);
    try {
      localStorage.setItem('aiSettings', JSON.stringify(newSettings));
    } catch {}
  };

  // Handle display settings changes
  const handleDisplaySettingsChange = (newDisplaySettings: DisplaySettings) => {
    setDisplaySettings(newDisplaySettings);
    try {
      localStorage.setItem('displaySettings', JSON.stringify(newDisplaySettings));
    } catch {}
  };

  const handleToggleAutonomous = (enabled: boolean) => {
    const newSettings = { ...aiSettings, autonomous: enabled };
    setAISettings(newSettings);
    setAutonomousMode(enabled);
    try {
      localStorage.setItem('aiSettings', JSON.stringify(newSettings));
    } catch {}
  };

  const handleImproveClick = async () => {
    if (!activeNote || isProcessing) return;
    setIsProcessing(true);
    try {
      const content = activeNote.content;
      const analysisResult = await analyzeContent(content);
      if (!analysisResult.needsImprovement) return;
      const aiResponse = await generateImprovements(content, analysisResult.improvements);
      if (!aiResponse || !aiResponse.trim()) return;
      const newContent = activeNote.content + '\n\n' + aiResponse;
      const aiSegment = {
        id: generateId(),
        type: 'ai' as const,
        text: aiResponse,
        startIndex: activeNote.content.length + 2,
        endIndex: newContent.length,
      };
      const updatedNote = {
        ...activeNote,
        content: newContent,
        segments: [...(activeNote.segments || []), aiSegment],
        updatedAt: new Date(),
      };
      handleUpdateNote(updatedNote);
    } catch (e) {
      console.error('Improve failed', e);
    } finally {
      setIsProcessing(false);
    }
  };

  // Stage 1: Analyze if content needs improvement
  const analyzeContent = async (content: string): Promise<{needsImprovement: boolean, improvements: string[], contentTopic?: string, responseType?: string}> => {
    try {
      const { AIProcessor } = await import('@/lib/ai');
      const aiProcessor = new AIProcessor('anthropic');
      const analysisPrompt = `Analyze this content and determine what kind of helpful response would be most valuable.\n\nContent: "${content}"\n\nCRITICAL INSTRUCTIONS:\n1. Read the ACTUAL content carefully\n2. Identify what the user is specifically talking about or asking\n3. Only suggest improvements that would genuinely help with THEIR specific topic\n4. DO NOT suggest generic improvements like "add counterarguments" unless directly relevant\n\nExamples of GOOD contextual responses:\n- If user asks about game development → suggest game concepts, technical approaches, monetization\n- If user discusses business ideas → add market insights, competitors, implementation steps\n- If user writes about travel → add practical tips, costs, recommendations\n- If user asks creative questions → brainstorm creative solutions, not analytical frameworks\n\nExamples of BAD responses to AVOID:\n- Generic templates like "to see a breakdown of key points"\n- Irrelevant suggestions like "explore counterarguments" for creative brainstorming\n- Cookie-cutter responses that could apply to any content\n\nRespond with JSON:\n{\n  "needsImprovement": boolean,\n  "improvements": ["specific contextual improvement 1", "specific contextual improvement 2"],\n  "contentTopic": "what this content is actually about",\n  "responseType": "creative" | "analytical" | "practical" | "research"\n}\n\nBe specific to the user's actual content and context.`;
      const tempNote = { ...activeNote!, content: analysisPrompt };
      const analysis = await aiProcessor.executeCommand('expand', tempNote);
      try {
        const result = JSON.parse(analysis.content);
        const generic = ['breakdown of key points','counterarguments','data or statistics','next steps or action items'];
        if (result?.improvements?.some((s: string)=> generic.some(g=> String(s).toLowerCase().includes(g))) && !isAnalyticalContent(content)) {
          const fb = simpleContextualAnalysis(content);
          return { ...fb, contentTopic: detectContentTopic(content).topic, responseType: 'practical' } as any;
        }
        return result;
      } catch {
        const fb = simpleContextualAnalysis(content);
        return { ...fb, contentTopic: detectContentTopic(content).topic, responseType: 'practical' } as any;
      }
    } catch (error) {
      console.error('Enhanced analysis failed:', error);
      const fb = simpleContextualAnalysis(content);
      return { ...fb, contentTopic: detectContentTopic(content).topic, responseType: 'practical' } as any;
    }
  };

  // Stage 2: Generate specific improvements
  const generateImprovements = async (content: string, improvements: string[]): Promise<string> => {
    const topicInfo = detectContentTopic(content);
    const improvementPrompt = `You are helping a user with their ${topicInfo.topic}. \n\nOriginal content: "${content}"\n\nContext: ${topicInfo.context}\n\nNeeded improvements: ${improvements.join(', ')}\n\nCRITICAL INSTRUCTIONS:\n1. Respond DIRECTLY to what the user is discussing\n2. If they asked a question, ANSWER it with specific, relevant ideas\n3. If they're brainstorming, ADD creative possibilities and concrete examples\n4. Stay focused on THEIR topic - don't drift into generic advice\n5. Be conversational and helpful, not templated\n\nExamples:\n- If about games: suggest specific game mechanics, audio features, AI integration ideas\n- If about business: provide market insights, implementation strategies, examples\n- If about travel: give practical tips, cost estimates, recommendations\n\nProvide a natural, contextual response that genuinely helps with their specific topic.`;
    try {
      const { AIProcessor } = await import('@/lib/ai');
      const aiProcessor = new AIProcessor('anthropic');
      const response = await aiProcessor.executeCommand('expand', { ...activeNote!, content: improvementPrompt });
      const { cleanAIText } = await import('@/lib/utils');
      const text = cleanAIText(response.content || '');
      if (isGenericTemplateResponse(text)) {
        return generateSimpleContextualResponse(content, topicInfo);
      }
      return text;
    } catch (error) {
      console.error('Contextual improvement generation failed:', error);
      return generateSimpleContextualResponse(content, topicInfo);
    }
  };

  function isGenericTemplateResponse(resp: string): boolean {
    const genericIndicators = [
      'breakdown of key points',
      'relevant examples or case studies',
      'potential counterarguments',
      'broader themes or implications',
      'data or statistics',
      'next steps or action items',
    ];
    const lower = resp.toLowerCase();
    return genericIndicators.some((g) => lower.includes(g));
  }

  function generateSimpleContextualResponse(content: string, topicInfo: ReturnType<typeof detectContentTopic>): string {
    if (topicInfo.topic === 'game development') {
      return `Game development with AI and audio is fascinating! Consider:\n• Voice-controlled gameplay mechanics\n• AI-generated music that responds to player actions\n• Procedural audio landscapes\n• AI NPCs with realistic speech\n• Audio-based puzzle games using AI recognition\n\nThe combination opens up unique gameplay possibilities that traditional games can't offer.`;
    }
    if (topicInfo.isBusiness && topicInfo.isQuestion) {
      return `This could be a viable business opportunity. Key considerations:\n• Market demand for innovative gaming experiences\n• Technical feasibility with current AI/audio tools\n• Potential revenue models (premium games, in-app purchases, subscriptions)\n• Competition from established game studios\n• Development costs and timeline`;
    }
    if (topicInfo.topic === 'travel planning') {
      return `For a weekend trip, consider costs (flights, hotel, transport), must-see spots, and weather. Book flexible fares, check local events, and plan a simple two-day itinerary to maximize time.`;
    }
    return `Interesting point! This could be developed further by exploring practical implications and considering specific approaches that fit this context.`;
  }

  // Fallback analysis for when AI is unavailable
  const simpleContentAnalysis = (content: string): {needsImprovement: boolean, improvements: string[]} => {
    const improvements: string[] = [];
    
    if (content.includes('?')) {
      improvements.push('answer questions');
    }
    
    const businessKeywords = ['business', 'startup', 'app', 'product', 'service', 'market', 'idea', 'project'];
    if (businessKeywords.some(word => content.toLowerCase().includes(word))) {
      improvements.push('expand business concept');
    }
    
    const vagueIndicators = ['maybe', 'perhaps', 'thinking about', 'wondering', 'considering', 'might', 'could'];
    if (vagueIndicators.some(word => content.toLowerCase().includes(word))) {
      improvements.push('clarify vague concepts');
    }
    
    if (content.toLowerCase().includes('story') || content.toLowerCase().includes('character')) {
      improvements.push('develop creative elements');
    }
    
    return {
      needsImprovement: improvements.length > 0 && content.length > 50,
      improvements
    };
  };

  // Fallback improvement generation
  const generateFallbackImprovement = (content: string, improvements: string[]): string => {
    if (improvements.includes('answer questions')) {
      return "That's a great question. Let me think through this with you...";
    }
    if (improvements.includes('expand business concept')) {
      return "Interesting business angle. Have you considered the target market and competitive landscape?";
    }
    if (improvements.includes('clarify vague concepts')) {
      return "Let me help clarify this concept with some specific examples...";
    }
    return "Here are some thoughts to build on your idea...";
  };

  // Autonomous AI processing (debounced, no looping)
  const lastAutoContentRef = useRef<string>('');
  const lastAutoAtRef = useRef<number>(0);

  useEffect(() => {
    if (!aiSettings.autonomous || !aiSettings.contextAnalysis || !activeNote || isProcessing) return;

    const content = (activeNote.content || '').trim();
    if (content.length < 30) return; // ignore tiny notes

    // If nothing changed since we last processed, bail
    if (content === lastAutoContentRef.current) return;

    const timeSinceLastEdit = Date.now() - activeNote.updatedAt.getTime();
    const timeSinceLastAuto = Date.now() - lastAutoAtRef.current;

    const analysisDelay = (aiSettings.analysisDelay || 5) * 1000;
    const cooldownDelay = (aiSettings.cooldownDelay || 15) * 1000;

    if (timeSinceLastEdit < analysisDelay || timeSinceLastAuto < cooldownDelay) return;

    const timer = setTimeout(async () => {
      setIsProcessing(true);
      lastAutoAtRef.current = Date.now();
      try {
        const analysisResult = await analyzeContent(content);
        if (!analysisResult.needsImprovement) {
          // mark this content as processed to avoid repeats
          lastAutoContentRef.current = content;
          return;
        }
        let aiResponse = await generateImprovements(content, analysisResult.improvements);
        
        // Add web links if enabled
        if (aiSettings.webLinking && aiResponse && aiResponse.trim()) {
          const linkSuggestions = generateLinkSuggestions(content);
          if (linkSuggestions.length > 0) {
            aiResponse = detectAndLinkify(aiResponse, linkSuggestions.slice(0, 2)); // Limit to 2 links
          }
        }
        
        if (aiResponse && aiResponse.trim()) {
          const newContent = content + '\n\n' + aiResponse;
          const aiSegment = {
            id: generateId(),
            type: 'ai' as const,
            text: aiResponse,
            startIndex: content.length + 2,
            endIndex: newContent.length,
          };
          const updatedNote = {
            ...activeNote,
            content: newContent,
            segments: [...(activeNote.segments || []), aiSegment],
            updatedAt: new Date(),
          };
          // mark after successful insertion to prevent loop
          lastAutoContentRef.current = updatedNote.content;
          handleUpdateNote(updatedNote);
        } else {
          lastAutoContentRef.current = content;
        }
      } catch (error) {
        console.error('Two-stage processing failed:', error);
      } finally {
        setIsProcessing(false);
      }
    }, 800); // short debounce; still gated by 5s/15s checks

    return () => clearTimeout(timer);
  }, [aiSettings.autonomous, aiSettings.contextAnalysis, aiSettings.analysisDelay, aiSettings.cooldownDelay, activeNote, isProcessing]);

  const generateAutonomousResponse = async (note: Note): Promise<string> => {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const userContent = note.content;

    // Try real AI first, then fallback to smart simulation
    try {
      const { AIProcessor } = await import('@/lib/ai');
      const aiProcessor = new AIProcessor();
      const suggestions = await aiProcessor.processNote(note);
      if (suggestions.length > 0) {
        return suggestions[0].content;
      }
    } catch (aiError) {
      console.log('Using autonomous simulation:', aiError);
    }

    // Smart autonomous simulation based on content analysis
    const contentType = detectContentType(userContent);
    const hasQuestions = userContent.includes('?');
    const isVague = hasVagueIndicators(userContent);
    const isIncomplete = userContent.length < 50 || userContent.endsWith('...');
    const lastUserBlock = note.blocks.filter(block => block.type === 'user').pop();
    const recentContent = lastUserBlock?.content || '';

    // Be contextually intelligent about what kind of help to provide
    if (hasQuestions) {
      return generateIntelligentAnswers(userContent);
    } else if (contentType === 'business') {
      return generateSmartBusinessInsights(recentContent, userContent);
    } else if (contentType === 'creative') {
      return generateCreativeCollaboration(recentContent, userContent);
    } else if (contentType === 'technical') {
      return generateTechnicalPartnership(recentContent, userContent);
    } else if (isVague || isIncomplete) {
      return generateThoughtfulQuestions(recentContent);
    } else {
      return generateNaturalContinuation(recentContent, userContent);
    }
  };

  const detectContentType = (content: string): string => {
    const lower = content.toLowerCase();
    if (lower.includes('business') || lower.includes('startup') || lower.includes('market') || lower.includes('revenue')) return 'business';
    if (lower.includes('story') || lower.includes('character') || lower.includes('creative') || lower.includes('write')) return 'creative';
    if (lower.includes('code') || lower.includes('app') || lower.includes('technical') || lower.includes('develop')) return 'technical';
    return 'general';
  };

  const hasVagueIndicators = (content: string): boolean => {
    const vagueTerms = ['maybe', 'perhaps', 'might', 'could', 'something', 'somehow', 'etc'];
    return vagueTerms.some(term => content.toLowerCase().includes(term));
  };

  const generateIntelligentAnswers = (content: string): string => {
    const questions = content.match(/[^.!?]*\?/g) || [];
    const responses = [
      `That's a great question. Based on what I know, here's how I'd approach it: ${questions[0]?.replace('?', '')} typically depends on your specific context, but generally speaking, the key factors to consider are user needs, technical feasibility, and market timing.`,
      `I can help with that question. From my experience, ${questions[0]?.replace('?', '').toLowerCase()} usually comes down to understanding your constraints and priorities. Let me think through this with you...`,
      `Interesting question! The answer to "${questions[0]?.replace('?', '')}" really depends on a few key variables. In most cases, I've seen success when people start by validating their assumptions first.`,
      `Good point to explore. When it comes to ${questions[0]?.replace('?', '').toLowerCase()}, there are a few different approaches you could take. The best path forward often depends on your specific situation and goals.`,
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const generateSmartBusinessInsights = (recentContent: string, fullContent: string): string => {
    const insights = [
      `Interesting business angle. Who's your target customer? And what problem does this solve that existing solutions don't?`,
      `This could work as SaaS. Key question: how will you get your first 100 customers?`,
      `I see potential here. Have you validated that people actually want this? Market timing matters a lot.`,
      `Good direction. What's your competitive advantage over existing solutions?`,
      `This could scale. What's your go-to-market strategy - direct sales, partnerships, or content marketing?`,
    ];
    return insights[Math.floor(Math.random() * insights.length)];
  };

  const generateCreativeCollaboration = (recentContent: string, fullContent: string): string => {
    const suggestions = [
      `Love this direction. What if the main character has a secret they don't even know about themselves?`,
      `Interesting concept. Could we make the setting more specific? Settings can become characters too.`,
      `Good character dynamics. What if someone from their past shows up to complicate things?`,
      `I see themes of transformation here. What if the external conflict mirrors their internal struggle?`,
      `This has potential. What's the core conflict that will drive the whole story?`,
    ];
    return suggestions[Math.floor(Math.random() * suggestions.length)];
  };

  const generateTechnicalPartnership = (recentContent: string, fullContent: string): string => {
    const insights = [
      `Technically doable. I'd start with Next.js and PostgreSQL for an MVP. What's your expected user load?`,
      `Database design will be key here. Are you thinking monolith or microservices? What's your team's expertise?`,
      `This could be built incrementally. Start with basic CRUD, then add complex features. Have you thought about caching?`,
      `Reminds me of systems I've seen succeed. Focus on data consistency first. Web app or mobile app?`,
      `Go API-first so you can add different frontends later. TypeScript will save debugging time.`,
    ];
    return insights[Math.floor(Math.random() * insights.length)];
  };

  const generateThoughtfulQuestions = (recentContent: string): string => {
    const questions = [
      `I'm following your thinking, but I'm curious about a few things. What's driving your interest in this particular direction? And what would success look like to you - are we talking about personal satisfaction, financial returns, or something else entirely?`,
      `This is interesting, but I feel like there might be more to unpack here. When you say "${recentContent.substring(0, 30)}...", what specific outcome are you hoping for? Sometimes getting clearer on the end goal helps clarify the path forward.`,
      `I want to make sure I understand where you're coming from. What's the context behind this idea - is this solving a problem you've experienced personally, or something you've observed in the market? That usually shapes how to approach it.`,
      `Good start, but I think we can dig deeper. What assumptions are you making here that might be worth questioning? Sometimes the most important insights come from examining what we take for granted.`,
    ];
    return questions[Math.floor(Math.random() * questions.length)];
  };

  const generateNaturalContinuation = (recentContent: string, fullContent: string): string => {
    const continuations = [
      `That's a solid foundation. I'm thinking about how to build on this. One approach would be to test the core assumption first - what if you started small and validated whether people actually want this before building the full solution?`,
      `I see where you're going with this. The logical next step might be to think about potential obstacles. What could go wrong, and how would you handle it? Sometimes anticipating problems early saves a lot of headaches later.`,
      `This has potential. I'm wondering about the practical side - what resources would you need to make this happen? Time, money, skills, connections? Breaking it down into concrete requirements often reveals the real path forward.`,
      `Interesting direction. I'm curious about the broader implications. If this works, what becomes possible that wasn't possible before? Sometimes the second-order effects are more valuable than the primary goal.`,
      `I like the thinking here. What if we considered some alternatives or variations? Sometimes the first idea points toward something even better, or there are multiple ways to achieve the same underlying goal.`,
    ];
    return continuations[Math.floor(Math.random() * continuations.length)];
  };


  const handleOpenCommandPalette = () => {
    setCommandPaletteOpen(true);
  };

  const handleExportNote = (format: 'markdown' | 'pdf') => {
    if (!activeNote) return;

    const exportContent = activeNote.content;
    const exportTitle = activeNote.title || `Note ${activeNote.id}`;

    if (format === 'markdown') {
      // Export as Markdown
      const markdownContent = `# ${exportTitle}\n\n${exportContent}`;
      const blob = new Blob([markdownContent], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${exportTitle.replace(/[^a-z0-9]/gi, '-')}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else if (format === 'pdf') {
      // Export as PDF using print
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <title>${exportTitle}</title>
              <style>
                @page { margin: 2cm; }
                body {
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                  line-height: 1.6;
                  color: #000;
                }
                h1 { font-size: 24pt; margin-bottom: 1em; }
                p { margin: 0.5em 0; }
              </style>
            </head>
            <body>
              <h1>${exportTitle}</h1>
              <div>${exportContent.replace(/\n/g, '<br>')}</div>
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.onload = () => {
          printWindow.focus();
          printWindow.print();
          printWindow.onafterprint = () => printWindow.close();
        };
      }
    }
  };

  // Add keyboard shortcut for command palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K or Ctrl+K to open command palette
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <Layout>
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        activeNote={activeNote}
        onCommand={handleSlashCommand}
        onCreateNote={handleCreateNote}
        onExport={handleExportNote}
      />

      <TopBar
        autonomousMode={autonomousMode}
        onToggleAutonomous={handleToggleAutonomous}
        onOpenCommandPalette={handleOpenCommandPalette}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => {
          const next = !sidebarCollapsed;
          setSidebarCollapsed(next);
          try { localStorage.setItem('sidebarCollapsed', String(next)); } catch {}
        }}
        aiPanelOpen={aiPanelOpen}
        onToggleAIPanel={() => {
          const next = !aiPanelOpen;
          setAiPanelOpen(next);
          try { localStorage.setItem('aiPanelOpen', String(next)); } catch {}
        }}
        onImprove={handleImproveClick}
        aiSettings={aiSettings}
        onSettingsChange={handleSettingsChange}
        displaySettings={displaySettings}
        onDisplaySettingsChange={handleDisplaySettingsChange}
      />
      
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {!sidebarCollapsed && (
          <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-shrink-0">
            <NotesPanel
              notes={notes}
              activeNoteId={activeNoteId}
              onSelectNote={handleSelectNote}
              onCreateNote={handleCreateNote}
              onDeleteNote={handleDeleteNote}
            />
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <SharedDocumentEditor
            note={activeNote}
            onUpdateNote={handleUpdateNote}
            onSlashCommand={handleSlashCommand}
            isProcessing={isProcessing}
            aiSettings={aiSettings}
            displaySettings={displaySettings}
          />
        </div>

        {aiPanelOpen && (
          <div className="w-96 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex-shrink-0">
            <LifelinePanel note={activeNote} isProcessing={isProcessing} />
          </div>
        )}
      </div>
    </Layout>
  );
}
