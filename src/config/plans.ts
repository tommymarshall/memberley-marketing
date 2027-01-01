import { APP_URL, preview } from "./site";

type ApiPlan = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  price_cents: number;
  price_formatted: string;
  billing_interval: "month" | "year";
  trial_days: number;
  platform_fee_percentage: number;
  includes_all_modules: boolean;
};

type MarketingPlan = {
  slug: string;
  name: string;
  price: string;
  interval: "month" | "year";
  tagline: string;
  featured: boolean;
  platformFeePercentage: number;
};

type AddOnModule = {
  name: string;
  price: string;
  description: string;
  /** Short pill next to the name — "New" for a just-launched module. */
  badge?: string;
};

const marketingMeta: Record<string, { featured: boolean; tagline: string }> = {
  starter: {
    featured: false,
    tagline: "Every module included every year, with no annual fee.",
  },
  community: {
    featured: true,
    tagline:
      "A flat annual price for established clubs, with no Memberley transaction fee.",
  },
};

// Shared by the preview, calculator, Help and comparison pages.
export const starterFeePercentage = 2;

const fallbackPlans: MarketingPlan[] = [
  {
    slug: "starter",
    name: "Starter",
    price: "$0",
    interval: "year",
    tagline: marketingMeta.starter.tagline,
    featured: false,
    platformFeePercentage: starterFeePercentage,
  },
  {
    slug: "community",
    name: "Community",
    price: "$500",
    interval: "year",
    tagline: marketingMeta.community.tagline,
    featured: true,
    platformFeePercentage: 0,
  },
];

let plans: MarketingPlan[] = fallbackPlans;
let catalog: ApiPlan[] | undefined;

try {
  if (!preview) {
    const response = await fetch(`${APP_URL}/api/v1/plans`, {
      signal: AbortSignal.timeout(10000),
      headers: { Accept: "application/json" },
    });

    if (response.ok) {
      const json = (await response.json()) as { data: ApiPlan[] };
      if (Array.isArray(json.data) && json.data.length > 0) {
        catalog = json.data;
        plans = json.data.map((plan): MarketingPlan => {
          const slug = plan.slug === "base" ? "community" : plan.slug;
          const name = plan.name === "Base" ? "Community" : plan.name;
          const meta = marketingMeta[slug] ?? {
            featured: false,
            tagline: plan.description ?? "",
          };

          return {
            slug,
            name,
            price: plan.price_formatted,
            interval: plan.billing_interval,
            tagline: meta.tagline,
            featured: meta.featured,
            platformFeePercentage: Number(plan.platform_fee_percentage ?? 0),
          };
        });
      }
    }
  }
} catch (error) {
  console.warn("Plans API fetch failed; using fallback pricing.", error);
}

// Never silently publish a different fee from the app. Offline design builds
// can use the fallback. A release must be checked against the actual API.
if (!preview && (catalog || String(import.meta.env.REQUIRE_PLAN_API) === "true")) {
  const starter = catalog?.find((plan) => plan.slug === "starter");
  if (
    !starter ||
    Number(starter.platform_fee_percentage) !== starterFeePercentage ||
    starter.includes_all_modules !== true ||
    starter.price_cents !== 0
  ) {
    throw new Error("Verify Starter pricing in /api/v1/plans before publishing.");
  }
}

export const starterPlan =
  plans.find((plan) => plan.slug === "starter") ?? fallbackPlans[0];
export const communityPlan =
  plans.find((plan) => plan.slug === "community") ?? fallbackPlans[1];

export const comparisonPricing = `Starter includes every module at ${starterFeePercentage}% per transaction. Community costs ${communityPlan.price}/yr with no Memberley fee per transaction. Modules are included in year one, then priced separately on Community.`;

export const communityPriceDollars = Number(
  communityPlan.price.replace(/[^0-9.]/g, ""),
);

export const modules: AddOnModule[] = [
  {
    name: "Facilities & reservations",
    price: "$250/yr",
    description: "Courts, lanes, rooms, approvals, and conflict checks.",
  },
  {
    name: "Front desk & check-in",
    price: "$250/yr",
    description: "Gate check-in, QR scanning, and guest-pass tracking.",
  },
  {
    name: "Point of sale",
    price: "$250/yr",
    description: "Snack bar and pro shop sales with daily reporting.",
  },
  {
    name: "Staffing",
    price: "$250/yr",
    badge: "New",
    description:
      "Lifeguard and gate shifts, a published schedule, and staff logins for the front desk.",
  },
  {
    name: "Residency rules",
    price: "$200/yr",
    badge: "New",
    description:
      "Residents-only tiers checked against your ZIP codes and streets, with one household per address.",
  },
  {
    name: "Classes & events",
    price: "$200/yr",
    description: "Registration, rosters, sessions, camps, and lessons.",
  },
  {
    name: "Communications",
    price: "$150/yr",
    description: "Email campaigns and SMS broadcasts to member segments.",
  },
  {
    name: "Assessments & capital fees",
    price: "$150/yr",
    badge: "New",
    description:
      "Capital contributions for a member’s first years, initiation fees, and one-time special assessments.",
  },
  {
    name: "Branded site & embed",
    price: "$100/yr",
    description:
      "A club website you can build and host in Memberley, or a member portal that fits the website you already have.",
  },
];
