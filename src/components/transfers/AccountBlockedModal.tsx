import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Ban } from "lucide-react";

interface AccountBlockedModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
}

export const AccountBlockedModal = ({ isOpen, onClose, message }: AccountBlockedModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md border-2 border-destructive bg-destructive/5">
        <div className="flex flex-col items-center text-center space-y-6 py-6">
          {/* Icon */}
          <div className="rounded-full bg-destructive/10 p-4">
            <Ban className="h-12 w-12 text-destructive" />
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-destructive tracking-wide">
            ACCOUNT BLOCKED
          </h2>

          {/* Divider */}
          <div className="w-full border-t-2 border-destructive/30" />

          {/* Message */}
          <div className="px-4 py-3 bg-destructive/10 rounded-lg border border-destructive/20 w-full">
            <p className="text-sm font-medium text-destructive">
              {message}
            </p>
          </div>

          {/* Divider */}
          <div className="w-full border-t-2 border-destructive/30" />

          {/* OK Button */}
          <Button
            onClick={onClose}
            variant="destructive"
            className="px-8"
          >
            OK
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
