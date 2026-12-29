// A fetch mock that answers by path, plus the sample payloads screen tests use.
import { jsonResponse } from '@/lib/test-utils';

type Routes = Record<string, { body: unknown; status?: number }>;

// Answers each request by the first route whose key is part of the URL; anything else is
// a 404, so a screen that asks for something unexpected fails loudly.
const mockApi = (routes: Routes) => {
  jest.mocked(fetch).mockImplementation((input) => {
    const url = String(input);
    const hit = Object.entries(routes).find(([key]) => url.includes(key));
    return Promise.resolve(hit ? jsonResponse(hit[1].body, hit[1].status) : jsonResponse({}, 404));
  });
};

export { mockApi };
export { builds, championFile, detail, match, profile, staticData } from './samples';
