import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Search,
  ClipboardList,
  HelpCircle,
  Expand,
  FileText,
  Share,
  Download,
  Check,
  Copy,
  FileDown
} from "lucide-react";
import { useExecuteCommand } from "@/hooks/use-ai-suggestions";
import { getSelectedText } from "@/lib/editor";
import { exportNote } from "@/lib/export";
import { createShareLink, copyShareLink } from "@/lib/share";
import { useToast } from "@/hooks/use-toast";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  noteId: string | null;
  noteContent: string;
}

interface Command {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  action: () => void;
  category: "slash" | "action";
}

export function CommandPalette({ isOpen, onClose, noteId, noteContent }: CommandPaletteProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const executeCommandMutation = useExecuteCommand();
  const { toast } = useToast();

  const handleSlashCommand = async (command: string) => {
    if (!noteId) return;
    
    const selectedText = getSelectedText();
    
    try {
      await executeCommandMutation.mutateAsync({
        command,
        content: noteContent,
        selectedText,
        noteId
      });
      onClose();
    } catch (error) {
      console.error(`Failed to execute ${command} command:`, error);
    }
  };

  const commands: Command[] = [
    {
      id: "research",
      label: "/research",
      description: "Research the selected topic automatically",
      icon: <Search className="w-4 h-4 text-blue-600" />,
      action: () => handleSlashCommand("research"),
      category: "slash"
    },
    {
      id: "plan",
      label: "/plan", 
      description: "Create a structured plan from your ideas",
      icon: <ClipboardList className="w-4 h-4 text-green-600" />,
      action: () => handleSlashCommand("plan"),
      category: "slash"
    },
    {
      id: "clarify",
      label: "/clarify",
      description: "Get clarification on vague concepts", 
      icon: <HelpCircle className="w-4 h-4 text-purple-600" />,
      action: () => handleSlashCommand("clarify"),
      category: "slash"
    },
    {
      id: "expand",
      label: "/expand",
      description: "Expand on the current topic with details",
      icon: <Expand className="w-4 h-4 text-orange-600" />,
      action: () => handleSlashCommand("expand"),
      category: "slash"
    },
    {
      id: "export-markdown",
      label: "Export as Markdown",
      description: "Download note as .md file",
      icon: <FileDown className="w-4 h-4" />,
      action: async () => {
        try {
          exportNote({
            format: 'markdown',
            noteTitle: `Note ${noteId}`,
            noteContent: noteContent,
            includeMetadata: true,
            timestamp: new Date(),
          });
          toast({
            title: "Export Successful",
            description: "Note exported as Markdown",
          });
          onClose();
        } catch (error) {
          toast({
            title: "Export Failed",
            description: error instanceof Error ? error.message : "Failed to export note",
            variant: "destructive",
          });
        }
      },
      category: "action"
    },
    {
      id: "export-pdf",
      label: "Export as PDF",
      description: "Download note as PDF file",
      icon: <Download className="w-4 h-4" />,
      action: async () => {
        try {
          exportNote({
            format: 'pdf',
            noteTitle: `Note ${noteId}`,
            noteContent: noteContent,
            includeMetadata: true,
            timestamp: new Date(),
          });
          toast({
            title: "Export Successful",
            description: "Opening print dialog for PDF export",
          });
          onClose();
        } catch (error) {
          toast({
            title: "Export Failed",
            description: error instanceof Error ? error.message : "Failed to export note",
            variant: "destructive",
          });
        }
      },
      category: "action"
    },
    {
      id: "share",
      label: "Share Note",
      description: "Generate shareable link",
      icon: <Share className="w-4 h-4" />,
      action: async () => {
        try {
          if (!noteId) {
            toast({
              title: "Error",
              description: "No note selected",
              variant: "destructive",
            });
            return;
          }

          const link = await createShareLink({
            noteId,
            noteTitle: `Note ${noteId}`,
            noteContent,
            expiresIn: 7 * 24 * 60 * 60 * 1000, // 7 days
            allowEditing: false,
          });

          setShareLink(link.url);
          setShowShareDialog(true);

          // Automatically copy to clipboard
          const copied = await copyShareLink(link.url);
          if (copied) {
            toast({
              title: "Share Link Created",
              description: "Link copied to clipboard",
            });
          } else {
            toast({
              title: "Share Link Created",
              description: link.url,
            });
          }
        } catch (error) {
          toast({
            title: "Share Failed",
            description: error instanceof Error ? error.message : "Failed to create share link",
            variant: "destructive",
          });
        }
      },
      category: "action"
    }
  ];

  const filteredCommands = commands.filter(command =>
    command.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    command.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const slashCommands = filteredCommands.filter(cmd => cmd.category === "slash");
  const actionCommands = filteredCommands.filter(cmd => cmd.category === "action");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, onClose]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-0 command-palette">
        <DialogTitle className="sr-only">Command Palette</DialogTitle>
        <DialogDescription className="sr-only">
          Search and execute commands for your note
        </DialogDescription>
        {/* Search Input */}
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Type a command or search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              autoFocus
              data-testid="input-command-search"
            />
          </div>
        </div>
        
        {/* Commands List */}
        <div className="max-h-80 overflow-y-auto">
          {/* Slash Commands */}
          {slashCommands.length > 0 && (
            <div className="p-2">
              <h4 className="text-xs font-medium text-muted-foreground px-2 py-1 mb-1">
                SLASH COMMANDS
              </h4>
              {slashCommands.map((command) => (
                <CommandItem
                  key={command.id}
                  command={command}
                  isLoading={executeCommandMutation.isPending}
                />
              ))}
            </div>
          )}
          
          {/* Quick Actions */}
          {actionCommands.length > 0 && (
            <div className="p-2 border-t border-border">
              <h4 className="text-xs font-medium text-muted-foreground px-2 py-1 mb-1">
                QUICK ACTIONS
              </h4>
              {actionCommands.map((command) => (
                <CommandItem
                  key={command.id}
                  command={command}
                  isLoading={false}
                />
              ))}
            </div>
          )}
          
          {/* No Results */}
          {filteredCommands.length === 0 && (
            <div className="p-4 text-center text-muted-foreground">
              No commands found for "{searchTerm}"
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface CommandItemProps {
  command: Command;
  isLoading: boolean;
}

function CommandItem({ command, isLoading }: CommandItemProps) {
  const getIconBackground = (commandId: string) => {
    switch (commandId) {
      case "research": return "bg-blue-100 dark:bg-blue-900/30";
      case "plan": return "bg-green-100 dark:bg-green-900/30"; 
      case "clarify": return "bg-purple-100 dark:bg-purple-900/30";
      case "expand": return "bg-orange-100 dark:bg-orange-900/30";
      default: return "bg-gray-100 dark:bg-gray-800";
    }
  };

  return (
    <div
      className="p-2 hover:bg-accent rounded cursor-pointer flex items-center gap-3 transition-colors"
      onClick={command.action}
      data-testid={`command-${command.id}`}
    >
      <div className={`w-8 h-8 ${getIconBackground(command.id)} rounded-md flex items-center justify-center`}>
        {command.icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">{command.label}</p>
        <p className="text-xs text-muted-foreground">{command.description}</p>
      </div>
      {isLoading && (
        <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      )}
    </div>
  );
}
