import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-md border-2 border-transparent bg-clip-padding text-label whitespace-nowrap transition-[translate,box-shadow,background-color,border-color] duration-150 ease-out select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:-translate-y-px hover:shadow-glow',
        accent: 'bg-accent text-accent-foreground hover:-translate-y-px',
        outline:
          'border-input bg-transparent text-foreground hover:border-foreground aria-expanded:border-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-muted aria-expanded:bg-muted',
        ghost: 'text-foreground hover:bg-muted aria-expanded:bg-muted',
        destructive: 'bg-destructive-soft text-destructive hover:border-destructive',
        link: 'text-primary-ink underline underline-offset-4',
      },
      size: {
        default: 'min-h-11 px-4',
        sm: 'min-h-11 rounded-sm px-3 text-[0.9375rem]',
        lg: 'min-h-13 px-6 text-[1.0625rem]',
        icon: 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
