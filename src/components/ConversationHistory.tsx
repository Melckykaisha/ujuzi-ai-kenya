import { formatDistanceToNow, differenceInHours } from "date-fns";
import { MessageSquare, Plus, Clock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { Conversation } from "@/hooks/useConversations";

interface ConversationHistoryProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  compact?: boolean;
}

export default function ConversationHistory({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  compact = false,
}: ConversationHistoryProps) {
  const getExpiresLabel = (expiresAt: string) => {
    const hours = differenceInHours(new Date(expiresAt), new Date());
    if (hours <= 0) return "Expiring soon";
    if (hours < 1) return "< 1h left";
    return `${hours}h left`;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-border">
        <Button onClick={onNew} size="sm" className="w-full gap-2">
          <Plus className="h-4 w-4" />
          New Conversation
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {conversations.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">
              No conversations yet
            </p>
          )}
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={`group relative rounded-md p-2.5 cursor-pointer transition-colors hover:bg-muted/80 ${
                activeId === conv.id ? "bg-muted" : ""
              }`}
              onClick={() => onSelect(conv.id)}
            >
              <div className="flex items-start gap-2">
                <MessageSquare className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{conv.title}</p>
                  {!compact && conv.last_message && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {conv.last_message.slice(0, 60)}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(conv.created_at), { addSuffix: true })}
                    </span>
                    <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 gap-0.5">
                      <Clock className="h-2.5 w-2.5" />
                      {getExpiresLabel(conv.expires_at)}
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(conv.id);
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
