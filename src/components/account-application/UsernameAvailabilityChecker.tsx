import { useEffect, useState } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UsernameAvailabilityCheckerProps {
  username: string;
  onAvailabilityChange?: (isAvailable: boolean) => void;
}

export const UsernameAvailabilityChecker = ({
  username,
  onAvailabilityChange,
}: UsernameAvailabilityCheckerProps) => {
  const [status, setStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const debouncedUsername = useDebounce(username, 500);

  useEffect(() => {
    const checkAvailability = async () => {
      if (!debouncedUsername || debouncedUsername.length < 3) {
        setStatus('idle');
        onAvailabilityChange?.(false);
        return;
      }

      setStatus('checking');

      try {
        // Check in profiles table if username exists
        const { data, error } = await supabase
          .from('profiles')
          .select('id')
          .eq('email', debouncedUsername)
          .maybeSingle();

        if (error) {
          console.error('Error checking username:', error);
          setStatus('idle');
          onAvailabilityChange?.(false);
          return;
        }

        const isAvailable = !data;
        setStatus(isAvailable ? 'available' : 'taken');
        onAvailabilityChange?.(isAvailable);
      } catch (error) {
        console.error('Error checking username:', error);
        setStatus('idle');
        onAvailabilityChange?.(false);
      }
    };

    checkAvailability();
  }, [debouncedUsername, onAvailabilityChange]);

  if (status === 'idle' || !username) return null;

  return (
    <div className="flex items-center gap-2 text-sm mt-1">
      {status === 'checking' && (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
          <span className="text-muted-foreground">Checking availability...</span>
        </>
      )}
      {status === 'available' && (
        <>
          <Check className="w-4 h-4 text-success" />
          <span className="text-success">Username is available</span>
        </>
      )}
      {status === 'taken' && (
        <>
          <X className="w-4 h-4 text-destructive" />
          <span className="text-destructive">Username is already taken</span>
        </>
      )}
    </div>
  );
};
