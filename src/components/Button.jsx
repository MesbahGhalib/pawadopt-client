const sizeClasses = { md: "paw-button-md", sm: "paw-button-sm" };
const variantClasses = { bordered: "paw-button-bordered", flat: "paw-button-flat", light: "paw-button-light" };

export default function Button({
  as: Component = "button", type = "button", size = "md", variant = "solid", color,
  isDisabled, isLoading, disabled, className = "", onClick, onPress, children, ...props
}) {
  const inactive = Boolean(disabled || isDisabled || isLoading);
  const classes = ["paw-button", sizeClasses[size], variantClasses[variant],
    color === "danger" && "paw-button-danger", className].filter(Boolean).join(" ");
  const content = <>{isLoading && <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />}{children}</>;
  if (Component !== "button" && inactive) {
    return <span className={classes} aria-disabled="true" aria-busy={Boolean(isLoading)}>{content}</span>;
  }
  const behavior = Component === "button" ? { type, disabled: inactive } : {};
  return <Component {...props} {...behavior} className={classes} onClick={onPress ?? onClick}
    aria-busy={isLoading || undefined}>{content}</Component>;
}
