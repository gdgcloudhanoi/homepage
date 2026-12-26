import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"

import { cn } from "@/lib/utils"

function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn("flex w-full flex-col", className)}
      {...props}
    />
  )
}

function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("border-b border-border", className)}
      {...props}
    />
  )
}

function AccordionTrigger({
  className,
  children,
  ...props
}: AccordionPrimitive.Trigger.Props) {
  return (
    <AccordionPrimitive.Header data-slot="accordion-header" className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/accordion-trigger flex min-w-0 flex-1 items-start rounded-sm py-4 text-left text-foreground outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring data-disabled:pointer-events-none data-disabled:text-ash",
          className
        )}
        {...props}
      >
        {/* As wide as the panel's indent, so the answer lines up with the question. */}
        <span aria-hidden className="w-4 shrink-0">
          <span className="group-aria-expanded/accordion-trigger:hidden noscript:invisible">
            +
          </span>
          <span className="hidden group-aria-expanded/accordion-trigger:inline">
            −
          </span>
        </span>
        <span className="min-w-0 wrap-break-word">{children}</span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({
  className,
  children,
  ...props
}: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className="text-body dark:text-foreground"
      {...props}
    >
      {/* Without JavaScript nothing can open the answer, so show it if it is in the HTML
          (hiddenUntilFound or keepMounted). Tailwind hides [hidden] with !important in its base
          layer, and only an earlier layer, theme, overrides that. */}
      <noscript>
        <style>
          {
            "@layer theme{[data-slot=accordion-content][hidden]{display:block!important}}"
          }
        </style>
      </noscript>
      <div
        className={cn(
          "pb-4 pl-4 wrap-break-word [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
          className
        )}
      >
        {children}
      </div>
    </AccordionPrimitive.Panel>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
