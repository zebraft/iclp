import {requireChatGPTUser} from '../chatgpt-auth';
import Search from './search';
export const dynamic='force-dynamic';
export const metadata={title:'院內館藏查詢 Library Search'};
export default async function Page(){await requireChatGPTUser('/search');return <Search/>;}
