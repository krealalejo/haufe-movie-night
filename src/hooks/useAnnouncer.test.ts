import { renderHook } from '@testing-library/react';
import { toast } from 'sonner';
import { useAnnouncer } from './useAnnouncer';

describe('useAnnouncer', () => {
  it('sends confirmations and errors to the toast region', () => {
    const success = vi.spyOn(toast, 'success');
    const error = vi.spyOn(toast, 'error');
    const { result } = renderHook(() => useAnnouncer());

    result.current.announce('Added to With Sam');
    result.current.announceError('Could not add');

    expect(success).toHaveBeenCalledWith('Added to With Sam');
    expect(error).toHaveBeenCalledWith('Could not add');
  });
});
