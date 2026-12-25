import { buttonVariants } from "@/components/ui/button";
import { hero } from "@/content/home";

// Placeholder until the home page is built.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-frame flex-1 flex-col items-start justify-center gap-6 px-4">
      <h1 className="text-display">{hero.title}</h1>
      <p>{hero.description}</p>
      <a className={buttonVariants()} href={hero.cta.href}>
        {hero.cta.label}
      </a>
    </main>
  );
}
