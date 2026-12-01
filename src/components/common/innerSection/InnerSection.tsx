import './inner-section.css'

interface InnerSectionPropsInterface{
    data:{
        page_title:string;
        description:string;
        slug:string;
    },
    parent?:string;
    slug?:string;
    isDescVisible?:boolean;
}

export default function InnerSection({data, parent, slug,isDescVisible=true}:InnerSectionPropsInterface) {
    return (
        <section className="inner-section">
            <div className="container">
                <div className="col-lg-10 mx-auto">
                    <div className="inner-text">
                        {data?.page_title && (
                            (data.slug === 'product-solutions' || data.slug === 'leadership' || (parent == 'blogs' && slug)) ? (
                                <p className="fade-up main_heading" data-aos="fade-up" data-aos-delay="300" data-aos-duration="1000" dangerouslySetInnerHTML={{__html:data.page_title}} />
                            ) : (
                                <h1 className="fade-up main_heading" data-aos="fade-up" data-aos-delay="300" data-aos-duration="1000" dangerouslySetInnerHTML={{__html:data.page_title}} />
                            )
                        )}
                        {data?.description && isDescVisible && (
                            <blockquote className="fade-up" data-aos="fade-up" data-aos-delay="300" data-aos-duration="1400" dangerouslySetInnerHTML={{__html:data.description}} />
                        )}
                    </div>
                </div>
            </div>
        </section>
    )
}