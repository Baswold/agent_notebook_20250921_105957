import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { AiSuggestion, InsertAiSuggestion } from "@shared/schema";

export function useAiSuggestions(noteId: string) {
  return useQuery<AiSuggestion[]>({
    queryKey: ["/api/notes", noteId, "suggestions"],
    enabled: !!noteId,
  });
}

export function useUpdateAiSuggestion() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertAiSuggestion> }) => {
      const response = await apiRequest("PATCH", `/api/suggestions/${id}`, data);
      return response.json();
    },
    onSuccess: (suggestion) => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/notes", suggestion.noteId, "suggestions"] 
      });
    },
  });
}

export function useExecuteCommand() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      command, 
      content, 
      selectedText, 
      noteId 
    }: { 
      command: string; 
      content: string; 
      selectedText?: string; 
      noteId: string;
    }) => {
      const response = await apiRequest("POST", `/api/commands/${command}`, {
        content,
        selectedText,
        noteId
      });
      return response.json();
    },
    onSuccess: (_, { noteId }) => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/notes", noteId, "suggestions"] 
      });
    },
  });
}

export function useDeleteAiSuggestion() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, noteId }: { id: string; noteId: string }) => {
      await apiRequest("DELETE", `/api/suggestions/${id}`);
      return { noteId };
    },
    onSuccess: ({ noteId }) => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/notes", noteId, "suggestions"] 
      });
    },
  });
}
