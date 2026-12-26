import type { MDXComponents } from "mdx/types";
import Link from "next/link";

// Required by @next/mdx in the App Router. Posts are styled by app/(article)/blog/[slug]/article.css.
const components: MDXComponents = {
  a: ({ href = "", ...props }) =>
    href.startsWith("/") ? <Link href={href} {...props} /> : <a href={href} {...props} />,
  // Wide blocks scroll inside themselves, and take focus so the keyboard can scroll them.
  pre: (props) => <pre {...props} tabIndex={0} />,
  table: (props) => (
    <div data-table tabIndex={0}>
      <table {...props} />
    </div>
  ),
};

export function useMDXComponents(): MDXComponents {
  return components;
}
