export type Link = { label: string; href: string };

export type ImageAsset = { src: string; width: number; height: number; alt: string };

export type Faq = { question: string; answer: string };

export type Stat = { value: string; label: string };

export type SocialNetwork = "github" | "facebook" | "instagram" | "linkedin" | "x" | "youtube";

export type SocialLink = { network: SocialNetwork; href: string };
