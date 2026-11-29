import { cva, type VariantProps } from "class-variance-authority";
import { type HTMLMotionProps, motion } from "motion/react";
import { forwardRef } from "react";
import { cn } from "../../lib/utils";

/** A soft glowing pill for secondary actions: palette colour, a shadow in the same colour, lowercase text. */
const glowButtonVariants = cva(
	"m-0 cursor-pointer rounded-3xl text-center font-semibold tracking-wider lowercase text-white whitespace-nowrap",
	{
		variants: {
			variant: {
				primary:
					"bg-primary shadow-[0_4px_12px_0_color-mix(in_srgb,var(--color-primary)_30%,transparent)]",
				secondary:
					"bg-secondary shadow-[0_4px_12px_0_color-mix(in_srgb,var(--color-secondary)_30%,transparent)]",
			},
			size: {
				sm: "py-2 px-3 text-sm",
				md: "py-2 px-5 text-md",
			},
		},
		defaultVariants: { variant: "primary", size: "md" },
	},
);

export interface GlowButtonProps
	extends HTMLMotionProps<"button">,
		VariantProps<typeof glowButtonVariants> {}

export const GlowButton = forwardRef<HTMLButtonElement, GlowButtonProps>(
	({ className, variant, size, type = "button", ...props }, ref) => (
		<motion.button
			ref={ref}
			type={type}
			className={cn(glowButtonVariants({ variant, size }), className)}
			whileHover={{ scale: 1.05, translateY: -2, transition: { duration: 0.2, ease: "easeIn" } }}
			whileTap={{ scale: 1, translateY: 1, transition: { duration: 0.1, ease: "easeIn" } }}
			{...props}
		/>
	),
);

GlowButton.displayName = "GlowButton";
