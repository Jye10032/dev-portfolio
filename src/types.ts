export type ImageInput = {
    src: ImageMetadata | string;
    alt?: string;
    caption?: string;
};

export type Language = 'zh-CN' | 'en';

export type Link = {
    text: string;
    en?: string;
    enHref?: string;
    sectionHref?: string;
    href: string;
};

export type HomeIntro = {
    lead?: string;
    text?: string;
};

export type HomeNowItem = {
    label: '当前项目' | '研究主题' | '近期整理';
    text: string;
    href?: string;
};

export type HomeFocusArea = {
    title: string;
    description: string;
    href: string;
    count: number;
};

export type HomeProofItem = {
    value: string;
    label: string;
};

export type UmamiAnalytics = {
    websiteId: string;
    scriptUrl?: string;
    shareId?: string;
};

export type SiteConfig = {
    website: string;
    avatar?: ImageInput;
    title: string;
    subtitle?: string;
    description: string;
    image?: ImageInput;
    headerNavLinks?: Link[];
    footerNavLinks?: Link[];
    socialLinks?: Link[];
    homeIntro?: HomeIntro;
    homeNow?: HomeNowItem[];
    umami?: UmamiAnalytics;
    postsPerPage?: number;
    projectsPerPage?: number;
};
