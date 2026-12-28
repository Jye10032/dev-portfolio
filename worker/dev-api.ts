// This route is injected only in the Astro development server.
import { visitorResponse } from './index';

export const prerender = false;
export const GET = () => visitorResponse(process.env.UMAMI_SHARE_ID);
