import Breadcrumbs from "@/components/common/breadcrumbs/Breadcrumbs";
import InnerSection from "@/components/common/innerSection/InnerSection";
import { apiFetch } from "@/lib/api";

import '@/styles/inner.css'
import { notFound } from "next/navigation";

export default async function ProductLayoutPage({ children }: { children: React.ReactNode }) {
    

    return (
        <>
            
            {children}
        </>
    )
}