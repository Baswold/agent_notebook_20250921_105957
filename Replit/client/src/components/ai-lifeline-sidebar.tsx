import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Lightbulb, 
  Check, 
  X, 
  Search, 
  ClipboardList, 
  HelpCircle, 
  Expand,
  FileText,
  ExternalLink,
  Activity
} from "lucide-react";
import { useAiSuggestions, useUpdateAiSuggestion, useDeleteAiSuggestion } from "@/hooks/use-ai-suggestions";
import type { AiSuggestion } from "@shared/schema";

interface AILifelineSidebarProps {
  noteId: string | null;
  isProcessing: boolean;
}

export function AILifelineSidebar({ noteId, isProcessing }: AILifelineSidebarProps) {
  const { data: suggestions = [] } = useAiSuggestions(noteId || "");
  const updateSuggestionMutation = useUpdateAiSuggestion();
  const deleteSuggestionMutation = useDeleteAiSuggestion();

  const pendingSuggestions = suggestions.filter(s => s.status === "pending");
  const processedSuggestions = suggestions.filter(s => s.status !== "pending");

  const handleAcceptSuggestion = async (suggestion: AiSuggestion) => {
    try {
      await updateSuggestionMutation.mutateAsync({
        id: suggestion.id,
        data: { status: "accepted" }
      });
    } catch (error) {
      console.error("Failed to accept suggestion:", error);
    }
  };

  const handleDismissSuggestion = async (suggestion: AiSuggestion) => {
    try {
      await deleteSuggestionMutation.mutateAsync({
        id: suggestion.id,
        noteId: suggestion.noteId
      });
    } catch (error) {
      console.error("Failed to dismiss suggestion:", error);
    }
  };

  return (
    <div className="w-96 bg-muted/20 border-l border-border flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold mb-2">AI Lifeline</h3>
        <p className="text-sm text-muted-foreground">Watch your ideas evolve with AI assistance</p>
      </div>
      
      {/* Processing Indicator */}
      {isProcessing && (
        <div className="px-4 py-3 bg-green-50 dark:bg-green-900/20 border-b border-border">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-green-500 animate-pulse" />
            <span className="text-sm font-medium text-green-700 dark:text-green-400">
              AI is analyzing your latest changes...
            </span>
          </div>
        </div>
      )}
      
      {/* No Note Selected */}
      {!noteId && (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <Lightbulb className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-medium text-muted-foreground mb-2">No Active Note</h3>
            <p className="text-sm text-muted-foreground">
              Select a note to see AI suggestions and idea evolution
            </p>
          </div>
        </div>
      )}
      
      {/* Lifeline Content */}
      {noteId && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Active Suggestions */}
          {pendingSuggestions.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-primary" />
                Active Suggestions
              </h4>
              
              <div className="space-y-2">
                {pendingSuggestions.map((suggestion) => (
                  <SuggestionCard
                    key={suggestion.id}
                    suggestion={suggestion}
                    onAccept={() => handleAcceptSuggestion(suggestion)}
                    onDismiss={() => handleDismissSuggestion(suggestion)}
                    isPending={updateSuggestionMutation.isPending || deleteSuggestionMutation.isPending}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* Processed Suggestions (Lifeline) */}
          {processedSuggestions.length > 0 && (
            <div className="border-t border-border pt-4">
              <h4 className="font-medium text-sm mb-3">Idea Evolution</h4>
              
              <div className="space-y-4">
                {processedSuggestions.map((suggestion, index) => (
                  <LifelineItem
                    key={suggestion.id}
                    suggestion={suggestion}
                    isLast={index === processedSuggestions.length - 1}
                  />
                ))}
              </div>
            </div>
          )}
          
          {/* Empty State */}
          {suggestions.length === 0 && !isProcessing && (
            <div className="text-center py-8">
              <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <h4 className="font-medium text-muted-foreground mb-2">No AI Activity Yet</h4>
              <p className="text-sm text-muted-foreground">
                Start writing to see AI suggestions and idea development
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface SuggestionCardProps {
  suggestion: AiSuggestion;
  onAccept: () => void;
  onDismiss: () => void;
  isPending: boolean;
}

function SuggestionCard({ suggestion, onAccept, onDismiss, isPending }: SuggestionCardProps) {
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "research": return <Search className="w-4 h-4 text-blue-600" />;
      case "plan": return <ClipboardList className="w-4 h-4 text-green-600" />;
      case "clarify": return <HelpCircle className="w-4 h-4 text-purple-600" />;
      case "expand": return <Expand className="w-4 h-4 text-orange-600" />;
      default: return <Lightbulb className="w-4 h-4 text-primary" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "research": return "bg-blue-100 dark:bg-blue-900/30";
      case "plan": return "bg-green-100 dark:bg-green-900/30";
      case "clarify": return "bg-purple-100 dark:bg-purple-900/30";
      case "expand": return "bg-orange-100 dark:bg-orange-900/30";
      default: return "bg-primary/10";
    }
  };

  return (
    <Card className="suggestion-card p-3 hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`w-6 h-6 rounded-md flex items-center justify-center ${getTypeColor(suggestion.type)}`}>
            {getTypeIcon(suggestion.type)}
          </div>
          <h4 className="font-medium text-sm capitalize">{suggestion.type} Suggestion</h4>
        </div>
        <span className="text-xs text-muted-foreground">
          {getTimeAgo(suggestion.createdAt!)}
        </span>
      </div>
      
      <p className="text-sm text-muted-foreground mb-3" data-testid={`text-suggestion-content-${suggestion.id}`}>
        {suggestion.content}
      </p>
      
      <div className="flex gap-2">
        <Button 
          size="sm" 
          onClick={onAccept}
          disabled={isPending}
          data-testid={`button-accept-suggestion-${suggestion.id}`}
        >
          <Check className="w-3 h-3 mr-1" />
          Accept
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onDismiss}
          disabled={isPending}
          data-testid={`button-dismiss-suggestion-${suggestion.id}`}
        >
          <X className="w-3 h-3 mr-1" />
          Dismiss
        </Button>
      </div>
    </Card>
  );
}

interface LifelineItemProps {
  suggestion: AiSuggestion;
  isLast: boolean;
}

function LifelineItem({ suggestion, isLast }: LifelineItemProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "accepted": return "bg-green-500";
      case "dismissed": return "bg-gray-400";
      default: return "bg-blue-500";
    }
  };

  return (
    <div className={`lifeline-item pl-6 relative ${!isLast ? "pb-4" : ""}`}>
      {!isLast && (
        <div className="absolute left-2 top-6 bottom-0 w-0.5 bg-border" />
      )}
      <div className={`absolute left-0 top-2 w-4 h-4 ${getStatusColor(suggestion.status)} rounded-full border-4 border-background`} />
      
      <Card className="p-3">
        <div className="flex items-start justify-between mb-2">
          <h4 className="font-medium text-sm capitalize">
            {suggestion.type} {suggestion.status === "accepted" ? "Added" : "Suggested"}
          </h4>
          <span className="text-xs text-muted-foreground">
            {getTimeAgo(suggestion.createdAt!)}
          </span>
        </div>
        <p className="text-sm text-muted-foreground" data-testid={`text-lifeline-content-${suggestion.id}`}>
          {suggestion.content}
        </p>
        
        {suggestion.metadata && (
          <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
            <strong>Context:</strong> {suggestion.metadata.reasoning}
          </div>
        )}
      </Card>
    </div>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
