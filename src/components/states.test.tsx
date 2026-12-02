import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmptyState, ErrorState, LoadingState } from './states';

describe('state components', () => {
  it('announces loading politely', () => {
    render(<LoadingState label="Loading lists…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading lists…');
  });

  it('draws a skeleton that screen readers skip', () => {
    const { container } = render(<LoadingState label="Loading movie…" variant="detail" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading movie…');
    expect(container.querySelector('[aria-hidden="true"]')?.children.length).toBe(2);
  });

  it('renders an empty state with its content', () => {
    render(
      <EmptyState title="No lists yet">
        <p>Create your first list.</p>
      </EmptyState>,
    );
    expect(screen.getByRole('heading', { name: 'No lists yet' })).toBeInTheDocument();
    expect(screen.getByText('Create your first list.')).toBeInTheDocument();
  });

  it('renders an error with retry', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<ErrorState message="Offline" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(<ErrorState message="Offline" onRetry={onRetry} retrying />);
    expect(screen.getByRole('button', { name: 'Trying again…' })).toBeDisabled();

    rerender(<ErrorState message="Offline" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
