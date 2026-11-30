import '@/styles/inner.css'


export default async function BlogsLayout({ children }: { children: React.ReactNode }) {

    return (
        <>
            {/* <InnerSection data={topData} />
            <Breadcrumbs data={topData} /> */}
            {children}
        </>
    )
}