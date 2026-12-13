import type { GetStaticPathsOptions, Page } from 'astro';
import { type CollectionEntry, getCollection } from 'astro:content';
import { miniDemos, type MiniDemo } from '../data/portfolio';
import siteConfig from '../data/site-config';
import { sortProjectsByOrder } from './data-utils';

export type ProjectArchive = { view: 'all'; page: Page<CollectionEntry<'projects'>> } | { view: 'demos'; page: Page<MiniDemo> };

export async function getProjectArchives({ paginate }: GetStaticPathsOptions) {
    const projects = (await getCollection('projects', ({ data }) => !data.draft)).sort(sortProjectsByOrder);
    const pageSize = siteConfig.projectsPerPage ?? 8;
    return [
        ...paginate(projects, { pageSize, params: { view: 'all' }, props: { view: 'all' } }),
        ...paginate(miniDemos, { pageSize, params: { view: 'demos' }, props: { view: 'demos' } })
    ];
}
