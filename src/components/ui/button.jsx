import { cn } from '@/lib/utils';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import * as React from 'react';

const buttonVariants = cva(
	'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[14px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
	{
		variants: {
			variant: {
				default: 'bg-blue-600 text-white shadow-[0_4px_6px_rgba(59,130,246,0.3)] hover:bg-[#1d4ed8] hover:shadow-[0_6px_12px_rgba(59,130,246,0.4)]',
				destructive: 'bg-red-500 text-white hover:bg-red-600 shadow-sm',
				outline: 'border border-[rgba(0,0,0,0.15)] bg-transparent hover:bg-gray-50 text-gray-900',
				secondary: 'bg-[#f3f4f6] text-[#1f2937] hover:bg-[#e5e7eb]',
				ghost: 'hover:bg-gray-100 text-gray-900',
				link: 'text-blue-600 underline-offset-4 hover:underline',
			},
			size: {
				default: 'min-h-[44px] px-4 py-2 md:px-6 md:py-2.5',
				sm: 'min-h-[36px] rounded-md px-3 md:px-4',
				lg: 'min-h-[48px] rounded-lg px-6 md:px-8 text-base',
				icon: 'h-10 w-10 min-h-[40px]',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
	const Comp = asChild ? Slot : 'button';
	return (
		<Comp
			className={cn(buttonVariants({ variant, size, className }))}
			ref={ref}
			{...props}
		/>
	);
});
Button.displayName = 'Button';

export { Button, buttonVariants };