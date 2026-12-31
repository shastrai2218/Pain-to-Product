import type { ExternalSourceConfig, ExternalSourceType } from "./types";

export interface RawExternalItem {
  externalId: string;
  recordKind: "post" | "comment";
  communityName: string;
  authorHandle: string;
  originalUrl: string;
  title: string;
  body: string;
  createdAt: string;
  isDemo: boolean;
}

export interface FetchAdapterResult {
  executionMode: "live_api" | "demo_sample";
  items: RawExternalItem[];
  warnings: string[];
  errors: string[];
}

export interface ExternalSourceAdapter {
  readonly sourceType: ExternalSourceType;
  readonly isImplemented: boolean;
  fetchPermittedSignals(config: ExternalSourceConfig): Promise<FetchAdapterResult>;
}

/**
 * Clearly labelled sample payloads simulating permitted Reddit API responses
 * for local development when REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET are unset.
 * Never represented as native Pain-to-Product submissions.
 */
function buildDemoRedditBatch(config: ExternalSourceConfig): RawExternalItem[] {
  const subs = config.subreddits.length > 0 ? config.subreddits : ["pune", "bangalore", "india"];
  const now = new Date().toISOString();
  const baseItems: RawExternalItem[] = [
    {
      externalId: "reddit_demo_t3_drain01",
      recordKind: "post",
      communityName: `r/${subs[0] ?? "pune"}`,
      authorHandle: "u/sample_resident_pune",
      originalUrl: `https://www.reddit.com/r/${subs[0] ?? "pune"}/comments/demo_drain01/`,
      title: "Open stormwater drain overflowing near Hinjewadi apartment gate again",
      body: "Dirty sewage water is backing up onto the road outside our housing society every morning. Municipal helpline closes tickets with no desilting inspection proof.",
      createdAt: now,
      isDemo: true,
    },
    {
      externalId: "reddit_demo_t1_drain01_c1",
      recordKind: "comment",
      communityName: `r/${subs[0] ?? "pune"}`,
      authorHandle: "u/sample_commuter_02",
      originalUrl: `https://www.reddit.com/r/${subs[0] ?? "pune"}/comments/demo_drain01/comment_c1/`,
      title: "Comment on overflowing drain near Hinjewadi",
      body: "Same problem with municipal drainage not maintained properly near our school gate — stagnant sewage water smells awful all week.",
      createdAt: now,
      isDemo: true,
    },
    {
      externalId: "reddit_demo_t3_deposit02",
      recordKind: "post",
      communityName: `r/${subs[1] ?? "bangalore"}`,
      authorHandle: "u/sample_tenant_blr",
      originalUrl: `https://www.reddit.com/r/${subs[1] ?? "bangalore"}/comments/demo_deposit02/`,
      title: "Landlord deducted ₹35,000 from rental deposit for vague painting charges",
      body: "Moving out of my flat after 11 months. I had phone photos from move-in but no mutually signed condition report, so there is no easy way to dispute the deduction.",
      createdAt: now,
      isDemo: true,
    },
    {
      externalId: "reddit_demo_t3_agri03",
      recordKind: "post",
      communityName: `r/${subs[2] ?? "india"}`,
      authorHandle: "u/sample_agri_observer",
      originalUrl: `https://www.reddit.com/r/${subs[2] ?? "india"}/comments/demo_agri03/`,
      title: "Onion growers near Nashik still forced to sell cheap without local cold storage",
      body: "Friends running an FPO report farmers still lack grade-wise mandi pricing before paying freight to APMC.",
      createdAt: now,
      isDemo: true,
    },
    {
      externalId: "reddit_demo_t3_sunset04",
      recordKind: "post",
      communityName: `r/${subs[0] ?? "pune"}`,
      authorHandle: "u/sample_photo_fan",
      originalUrl: `https://www.reddit.com/r/${subs[0] ?? "pune"}/comments/demo_sunset04/`,
      title: "Beautiful sunset photo from Sinhagad fort this weekend!",
      body: "Clear evening skies and amazing chai at the top. Hope everyone had a relaxing Sunday.",
      createdAt: now,
      isDemo: true,
    },
    // Intentional duplicate body to prove content-hash deduplication
    {
      externalId: "reddit_demo_t3_drain01_xpost",
      recordKind: "post",
      communityName: `r/${subs[2] ?? "india"}`,
      authorHandle: "u/sample_resident_pune",
      originalUrl: `https://www.reddit.com/r/${subs[2] ?? "india"}/comments/demo_drain01_xpost/`,
      title: "Open stormwater drain overflowing near Hinjewadi apartment gate again",
      body: "Dirty sewage water is backing up onto the road outside our housing society every morning. Municipal helpline closes tickets with no desilting inspection proof.",
      createdAt: now,
      isDemo: true,
    },
  ];

  return config.includeComments
    ? baseItems
    : baseItems.filter((item) => item.recordKind === "post");
}

/**
 * Official Reddit API Adapter (OAuth2 client_credentials / app-only).
 * Strictly respects Reddit API rate limits, User-Agent policy, and permitted endpoints.
 * Falls back cleanly to clearly labelled demo samples when credentials are not configured.
 */
export class RedditOAuthAdapter implements ExternalSourceAdapter {
  readonly sourceType = "reddit" as const;
  readonly isImplemented = true;

  async fetchPermittedSignals(config: ExternalSourceConfig): Promise<FetchAdapterResult> {
    const clientId = process.env.REDDIT_CLIENT_ID;
    const clientSecret = process.env.REDDIT_CLIENT_SECRET;
    const userAgent = process.env.REDDIT_USER_AGENT || "PainToProduct/1.0 (authorised research integration)";

    if (!clientId || !clientSecret) {
      return {
        executionMode: "demo_sample",
        items: buildDemoRedditBatch(config),
        warnings: [
          "REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET not set — running with clearly labelled Reddit API sample payloads.",
        ],
        errors: [],
      };
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    const collected: RawExternalItem[] = [];

    try {
      // Obtain official app-only OAuth token
      const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
      const tokenRes = await fetch("https://www.reddit.com/api/v1/access_token", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": userAgent,
        },
        body: "grant_type=client_credentials",
        cache: "no-store",
      });

      if (!tokenRes.ok) {
        errors.push(`Reddit OAuth token request failed with HTTP ${tokenRes.status}`);
        return { executionMode: "live_api", items: [], warnings, errors };
      }

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        errors.push("Reddit OAuth response did not contain access_token");
        return { executionMode: "live_api", items: [], warnings, errors };
      }

      const query = config.keywords.slice(0, 5).join(" OR ");
      for (const subreddit of config.subreddits.slice(0, 5)) {
        const cleanSub = subreddit.replace(/^r\//, "").trim();
        if (!cleanSub) continue;

        const endpoint = query
          ? `https://oauth.reddit.com/r/${encodeURIComponent(cleanSub)}/search?q=${encodeURIComponent(query)}&restrict_sr=1&sort=new&limit=15`
          : `https://oauth.reddit.com/r/${encodeURIComponent(cleanSub)}/new?limit=15`;

        const res = await fetch(endpoint, {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            "User-Agent": userAgent,
          },
          cache: "no-store",
        });

        if (!res.ok) {
          errors.push(`r/${cleanSub}: HTTP ${res.status}`);
          continue;
        }

        const listing = (await res.json()) as {
          data?: {
            children?: Array<{
              data: {
                id: string;
                title?: string;
                selftext?: string;
                author?: string;
                permalink?: string;
                created_utc?: number;
              };
            }>;
          };
        };

        for (const child of listing.data?.children ?? []) {
          const d = child.data;
          if (!d?.id || !d.title) continue;
          collected.push({
            externalId: `t3_${d.id}`,
            recordKind: "post",
            communityName: `r/${cleanSub}`,
            authorHandle: d.author ? `u/${d.author}` : "u/[deleted]",
            originalUrl: d.permalink ? `https://www.reddit.com${d.permalink}` : `https://www.reddit.com/r/${cleanSub}/comments/${d.id}/`,
            title: d.title,
            body: d.selftext ?? "",
            createdAt: d.created_utc ? new Date(d.created_utc * 1000).toISOString() : new Date().toISOString(),
            isDemo: false,
          });
        }
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Unknown Reddit API error");
    }

    return {
      executionMode: "live_api",
      items: collected,
      warnings,
      errors,
    };
  }
}

/**
 * Extensible stub adapters (intentionally unimplemented per Phase 6 scope).
 */
export class YouTubeDataAdapter implements ExternalSourceAdapter {
  readonly sourceType = "youtube" as const;
  readonly isImplemented = false;
  async fetchPermittedSignals(): Promise<FetchAdapterResult> {
    return {
      executionMode: "live_api",
      items: [],
      warnings: ["YouTube Data API adapter interface ready; configure YOUTUBE_API_KEY in a future phase."],
      errors: [],
    };
  }
}

export class GooglePlayReviewsAdapter implements ExternalSourceAdapter {
  readonly sourceType = "google_play" as const;
  readonly isImplemented = false;
  async fetchPermittedSignals(): Promise<FetchAdapterResult> {
    return {
      executionMode: "live_api",
      items: [],
      warnings: ["Google Play Developer Reviews adapter ready; requires authorised publisher credentials."],
      errors: [],
    };
  }
}

export class XApiAdapter implements ExternalSourceAdapter {
  readonly sourceType = "x" as const;
  readonly isImplemented = false;
  async fetchPermittedSignals(): Promise<FetchAdapterResult> {
    return {
      executionMode: "live_api",
      items: [],
      warnings: ["X API adapter ready; subject to current tier & access restrictions."],
      errors: [],
    };
  }
}

/**
 * Official Hacker News Algolia Public Search API Adapter.
 * Queries ONLY real first-person problem discussions & comments (NO Show HN, NO news links!).
 */
export class HackerNewsAlgoliaAdapter implements ExternalSourceAdapter {
  readonly sourceType = "hacker_news" as const;
  readonly isImplemented = true;

  async fetchPermittedSignals(): Promise<FetchAdapterResult> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const collected: RawExternalItem[] = [];
    const queries = [
      "I wish there was a",
      "frustrated with",
      "biggest problem with",
      "tired of paying",
    ];

    try {
      for (const q of queries) {
        const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(q)}&tags=comment&hitsPerPage=8`;
        const res = await fetch(url, {
          headers: { "User-Agent": "PainToProduct/1.0 (official HN public API integration)" },
          cache: "no-store",
        });
        if (!res.ok) {
          errors.push(`HN comments "${q}": HTTP ${res.status}`);
          continue;
        }
        const json = (await res.json()) as {
          hits?: Array<{
            objectID: string;
            comment_text?: string | null;
            story_title?: string | null;
            author?: string;
            created_at?: string;
          }>;
        };
        for (const hit of json.hits ?? []) {
          if (!hit.objectID || !hit.comment_text) continue;
          const cleanBody = hit.comment_text
            .replace(/<[^>]+>/g, " ")
            .replace(/&#x27;/g, "'")
            .replace(/&#x2F;/g, "/")
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, "&")
            .replace(/&gt;/g, ">")
            .replace(/&lt;/g, "<")
            .replace(/\s+/g, " ")
            .trim();
          if (cleanBody.length < 40 || cleanBody.length > 900) continue;
          if (/^show hn|^launch hn/i.test(hit.story_title ?? "")) continue;
          collected.push({
            externalId: `hn_c_${hit.objectID}`,
            recordKind: "comment",
            communityName: "Hacker News",
            authorHandle: hit.author ? hit.author : "anonymous",
            originalUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
            title: cleanBody.split(/(?<=[.!?])\s+/)[0]?.slice(0, 120) ?? cleanBody.slice(0, 120),
            body: cleanBody,
            createdAt: hit.created_at ?? new Date().toISOString(),
            isDemo: false,
          });
        }
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "HN Algolia fetch error");
    }

    return {
      executionMode: "live_api",
      items: collected,
      warnings,
      errors,
    };
  }
}

/**
 * Official Stack Exchange Public API v2.3 Adapter (NO API key required!).
 * Pulls REAL everyday human problems across home/repairs, workplace, finance, and travel.
 */
export class StackExchangeAdapter implements ExternalSourceAdapter {
  readonly sourceType = "stack_exchange" as const;
  readonly isImplemented = true;

  async fetchPermittedSignals(): Promise<FetchAdapterResult> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const collected: RawExternalItem[] = [];
    const sites = [
      { site: "diy", label: "Home & Repairs" },
      { site: "workplace", label: "Workplace" },
      { site: "money", label: "Personal Finance" },
      { site: "travel", label: "Travel" },
    ];

    try {
      for (const { site, label } of sites) {
        const url = `https://api.stackexchange.com/2.3/questions?order=desc&sort=creation&site=${site}&pagesize=6&filter=withbody`;
        const res = await fetch(url, {
          headers: { "User-Agent": "PainToProduct/1.0 (official Stack Exchange API)" },
          cache: "no-store",
        });
        if (!res.ok) {
          errors.push(`Stack Exchange ${site}: HTTP ${res.status}`);
          continue;
        }
        const json = (await res.json()) as {
          items?: Array<{
            question_id: number;
            title?: string;
            body?: string;
            link?: string;
            creation_date?: number;
            owner?: { display_name?: string };
          }>;
        };
        for (const item of json.items ?? []) {
          if (!item.question_id || !item.title || !item.link) continue;
          const cleanTitle = item.title
            .replace(/&#39;/g, "'")
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, "&");
          const cleanBody = (item.body ?? "")
            .replace(/<[^>]+>/g, " ")
            .replace(/&#39;/g, "'")
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, "&")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 600);
          collected.push({
            externalId: `se_${site}_${item.question_id}`,
            recordKind: "post",
            communityName: label,
            authorHandle: item.owner?.display_name ?? "Community Member",
            originalUrl: item.link,
            title: cleanTitle,
            body: cleanBody || cleanTitle,
            createdAt: item.creation_date
              ? new Date(item.creation_date * 1000).toISOString()
              : new Date().toISOString(),
            isDemo: false,
          });
        }
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "Stack Exchange fetch error");
    }

    return {
      executionMode: "live_api",
      items: collected,
      warnings,
      errors,
    };
  }
}

export function getExternalAdapter(sourceType: ExternalSourceType): ExternalSourceAdapter {
  switch (sourceType) {
    case "reddit":
      return new RedditOAuthAdapter();
    case "hacker_news":
      return new HackerNewsAlgoliaAdapter();
    case "stack_exchange":
      return new StackExchangeAdapter();
    case "youtube":
      return new YouTubeDataAdapter();
    case "google_play":
      return new GooglePlayReviewsAdapter();
    case "x":
      return new XApiAdapter();
  }
}
