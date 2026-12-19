import Site, { metadata } from "../../../site";
import { slugs } from "@/features/tools";

type Props = { params: Promise<{ slug?: string[] }> };
export const dynamicParams = false;
export function generateStaticParams() { return slugs.map(slug => ({ slug: slug ? [slug] : [] })); }
export async function generateMetadata({ params }: Props) { return metadata("vi", (await params).slug?.join("/") ?? ""); }
export default async function Page({ params }: Props) { return <Site locale="vi" slug={(await params).slug?.join("/") ?? ""} />; }
