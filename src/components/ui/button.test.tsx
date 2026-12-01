import { render, screen } from '@testing-library/react';
import { Button, buttonVariants } from './button';

describe('Button', () => {
  it('renders the accent variant on the curtain red tokens', () => {
    render(<Button variant="accent">Surprise me</Button>);
    expect(screen.getByRole('button', { name: 'Surprise me' })).toHaveClass(
      'bg-accent',
      'text-accent-foreground',
      'min-h-11',
    );
  });

  it('keeps every size at least 44px tall', () => {
    expect(buttonVariants({ size: 'sm' })).toContain('min-h-11');
    expect(buttonVariants({ size: 'icon' })).toContain('size-11');
  });
});
