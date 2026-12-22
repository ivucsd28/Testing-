import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { getBoard } from "@/lib/board";
import { listing } from "@/lib/listing";

export const metadata: Metadata = { title: "Cart" };
export const revalidate = 21600;

export default async function Page() {
  return <><div className="title"><h1>Cart</h1></div><CartView {...listing(await getBoard())} /></>;
}
