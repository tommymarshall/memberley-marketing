import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const outputDirectory = new URL('../dist/', import.meta.url);
const pagePaths = [
    'index.html',
    'help/index.html',
    'security/index.html',
    'privacy/index.html',
    'terms/index.html',
    'alternatives/member-splash/index.html',
    'alternatives/pooldues/index.html',
    'alternatives/courtreserve/index.html',
    'alternatives/wild-apricot/index.html',
    'alternatives/clubexpress/index.html',
];

const competitorLogos = {
    'alternatives/member-splash/index.html': '/competitors/member-splash.png',
    'alternatives/pooldues/index.html': '/competitors/pooldues.png',
    'alternatives/courtreserve/index.html': '/competitors/courtreserve.svg',
    'alternatives/wild-apricot/index.html': '/competitors/wild-apricot.svg',
    'alternatives/clubexpress/index.html': '/competitors/clubexpress.png',
};

const pages = await Promise.all(
    pagePaths.map(async (pagePath) => {
        const html = await readFile(new URL(pagePath, outputDirectory), 'utf8');
        return { pagePath, html };
    }),
);

for (const { pagePath, html } of pages) {
    assert.match(html, /id="site-header"/, `${pagePath} must use the shared header`);
    assert.match(
        html,
        /id="site-header" class="fixed inset-x-0/,
        `${pagePath} must keep the floating header out of document flow`,
    );
    assert.match(
        html,
        /site-header-offset/,
        `${pagePath} must preserve content clearance behind the fixed header`,
    );
    assert.match(
        html,
        /Built in Northern Virginia for the clubs that bring neighbors together\./,
        `${pagePath} must use the shared footer`,
    );
    assert.match(
        html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] ?? '',
        /<a\b[^>]*href="https:\/\/memberley-status\.laravel\.cloud\/"[^>]*>\s*Status\s*<\/a>/,
        `${pagePath} must link to Memberley Status in the footer`,
    );
    assert.doesNotMatch(html, /14-day/, `${pagePath} still contains old trial copy`);
    assert.match(
        html,
        /<a href="#main" class="skip-link">/,
        `${pagePath} must start with the keyboard skip link`,
    );
    assert.match(html, /<main id="main">/, `${pagePath} must expose a main landmark for the skip link`);
    assert.match(
        html,
        /Start your free trial/,
        `${pagePath} must use the shared trial CTA label`,
    );
    assert.doesNotMatch(
        html,
        /Start (a |your )?45-day (free )?trial|>\s*45-day free trial\s*<\/a>/,
        `${pagePath} still uses a retired trial CTA variant`,
    );
    assert.doesNotMatch(
        html,
        /support@memberley\.com/,
        `${pagePath} must point at tommy@memberley.com, not the retired support@ address`,
    );

    // A board checking Memberley out has to be able to reach these from
    // wherever they land.
    for (const path of ['/security', '/privacy', '/terms']) {
        assert.ok(html.includes(`href="${path}"`), `${pagePath} must link to ${path}`);
    }

    // A slow or hung vendor must never hold up the page: a plain stylesheet link
    // to fonts.googleapis.com blanked it until Google answered, and a deferred
    // GhostChat tag held DOMContentLoaded just as long.
    const outsideNoscript = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
    for (const link of outsideNoscript.match(/<link\b[^>]*>/g) ?? []) {
        assert.ok(
            !(/\brel="stylesheet"/.test(link) && /\bhref="https?:\/\//.test(link)),
            `${pagePath} loads a third-party stylesheet that blocks first paint: ${link}`,
        );
    }
    for (const script of outsideNoscript.match(/<script\b[^>]*\bsrc="https?:\/\/[^"]*"[^>]*>/g) ?? []) {
        assert.match(script, /\basync\b/, `${pagePath} loads a third-party script that is not async: ${script}`);
    }
    if (process.env.PUBLIC_MEMBERLEY_PREVIEW === 'true') {
        assert.match(html, /noindex,nofollow/);
        assert.doesNotMatch(html, /ghostchat\.dev|connect\.facebook\.net|googletagmanager\.com|posthog\.init/);
        continue;
    }
    assert.doesNotMatch(html, /Customize preview|memberley-summer\.zip|noindex,nofollow/);
    assert.match(
        html,
        /window\.addEventListener\('load'[\s\S]*?api\.ghostchat\.dev\/widget\.js/,
        `${pagePath} must inject the GhostChat widget after the page has loaded`,
    );
}

for (const [pagePath, logo] of Object.entries(competitorLogos)) {
    const html = pages.find((page) => page.pagePath === pagePath)?.html ?? '';
    assert.match(
        html,
        /no Memberley fee/,
        `${pagePath} price row must mention the no-fee Community plan`,
    );
    assert.match(html, /Starter includes every module at 2% per transaction/, `${pagePath} must match the Starter calculator`);
    assert.match(
        html,
        /Club website builder &amp; hosting/,
        `${pagePath} must compare club website builder and hosting`,
    );
    assert.match(
        html,
        /Build &amp; host · or keep your current site/,
        `${pagePath} must say Memberley can host a club site or keep the current one`,
    );
    assert.doesNotMatch(html, /§/, `${pagePath} must not decorate eyebrows with section signs`);
    assert.match(
        html,
        /\/memberley-amper-light\.svg/,
        `${pagePath} comparison table must show the Memberley logo`,
    );
    assert.ok(
        html.split(logo).length >= 3,
        `${pagePath} must show the competitor logo in both the hero and the comparison table`,
    );
}

const homepage = pages.find(({ pagePath }) => pagePath === 'index.html')?.html ?? '';

for (const path of [
    '/alternatives/member-splash',
    '/alternatives/pooldues',
    '/alternatives/courtreserve',
    '/alternatives/wild-apricot',
    '/alternatives/clubexpress',
]) {
    assert.ok(homepage.includes(path), `Homepage must link to ${path}`);
}

assert.match(homepage, /Enjoy your Seasons/, 'Homepage hero must use the approved headline');
assert.doesNotMatch(
    homepage,
    /Less admin\.|More summer\./,
    'Homepage must not keep the retired hero headline',
);
assert.match(homepage, /45-day free trial/, 'Homepage must emphasize the extended trial');
assert.match(homepage, /https:\/\/demo\.memberley\.com/, 'Homepage must link to the live demo');
assert.doesNotMatch(
    homepage,
    /One workspace for the whole season/,
    'Homepage must not include the retired season audience strip',
);
assert.match(homepage, /role="tablist"/, 'Feature tour must be present');
assert.equal((homepage.match(/role="tab"/g) ?? []).length, 6);
assert.match(homepage, /src="\/summer\/club.webp"/, 'Club illustration missing');
assert.match(homepage, /id="volume-slider"/, 'Pricing should include the plan calculator');
assert.match(
    homepage,
    /id="volume-slider"[\s\S]*?max="750000"/,
    'Volume slider should reach $750,000',
);
assert.match(homepage, /data-percent="2"/, 'Starter uses 2% of transaction volume');
const moduleCount = (homepage.match(/<input type="checkbox" value="\d+"/g) ?? []).length;
assert.ok(moduleCount > 0, 'Community renewal should list optional modules');
assert.ok(homepage.includes(`2% of every transaction. All ${moduleCount} modules included every year.`));
assert.match(homepage, /Community pricing after year one/);
assert.match(homepage, /<output>\s*\$700\s*<\/output>/, 'Starter costs $700 on $35,000');
assert.match(homepage, /id="year-two"/, 'Show renewal costs for selected modules');
for (const image of ['club.webp','club-sm.webp','tote.webp']) {
    assert.ok((await stat(new URL('summer/' + image, outputDirectory))).size > 0);
}
assert.match(homepage, /\/product\/payments\.webp/, 'Homepage must include product proof');
assert.match(homepage, /id="website"/, 'Homepage must include the club website section');
assert.match(homepage, /\/product\/website\.webp/, 'Homepage must show the website editor');
assert.match(
    homepage,
    /build and host its public website in Memberley/,
    'Homepage website section must say a club can build and host its site',
);
const guestPassVideo = 'product/guest-passes.mp4';
assert.ok(homepage.includes(`href="/${guestPassVideo}"`), 'Guest pass demo must work without JavaScript');
assert.ok((await stat(new URL(guestPassVideo, outputDirectory))).size > 0, 'Build must ship the guest pass video');
const guestPassDialog = homepage.match(/<dialog\b[^>]*id="guest-pass-dialog"[^>]*>[\s\S]*?<\/dialog>/)?.[0] ?? '';
assert.match(guestPassDialog, /closedby="any"/, 'Let the browser distinguish backdrop clicks from video drags');
const player = guestPassDialog.match(/<video\b[^>]*>/)?.[0] ?? '';
assert.match(player, /\bcontrols\b/, 'The walkthrough must have playback controls');
assert.match(player, /preload="none"/, 'The walkthrough must not preload on page load');
assert.doesNotMatch(player, /\bautoplay\b/, 'Playback must be user-initiated');
assert.match(
    homepage,
    /\/summer\/club-sm\.webp 840w/,
    'Homepage hero image must ship responsive sources',
);
assert.match(
    homepage,
    /\/product\/dashboard\.webp/,
    'Homepage demo section must show the dashboard, not repeat the hero roster',
);
assert.match(homepage, /class="hero-facts/, 'Homepage hero must list the trial terms as facts');
assert.match(
    homepage,
    /Standard Stripe processing fees apply/,
    'Homepage pricing must disclose processing fees next to the plans',
);
assert.match(
    homepage,
    /Using something else\?/,
    'Homepage comparison grid must catch clubs on unlisted systems',
);
assert.doesNotMatch(
    homepage,
    /data-palette/,
    'Production markup must not expose the retired palette switcher',
);
assert.doesNotMatch(
    homepage,
    /data-placeholder-testimonials/,
    'Placeholder testimonials must never ship in a production build',
);

assert.match(
    homepage,
    />\s*Staffing\s*<\/span>[\s\S]*?\$250\/yr/,
    'Homepage pricing must list the Staffing module at its seeded price',
);

// The app lets clubs invite staff aged 14 to 17 (plan 023); these legal
// sentences have to be live before that ships.
const termsPage = pages.find(({ pagePath }) => pagePath === 'terms/index.html')?.html ?? '';
const privacyPage = pages.find(({ pagePath }) => pagePath === 'privacy/index.html')?.html ?? '';

assert.match(
    termsPage,
    /may invite a person aged 14 to 17 to use the Service as one of its staff/,
    'Terms must carry the teen-staff exception to the 18+ rule',
);
assert.match(
    privacyPage,
    /Organizations may invite people aged 14 to 17 to work as staff\./,
    'Privacy Policy must describe what teen staff accounts hold',
);
assert.match(
    privacyPage,
    /Staff records, for people an Organization schedules as staff:/,
    'Privacy Policy must list staff records among the information collected',
);
assert.match(
    privacyPage,
    /never for staff an Organization has marked as under 18/,
    'Privacy Policy must say advertising tags never load for staff under 18',
);

// The app's time clock records staff hours and pay rates (plan 028); these
// sentences have to be live before that ships.
assert.match(
    privacyPage,
    /hours worked \(clock-in and clock-out times, with the IP address and device used\), payroll IDs, pay rates and estimated pay/,
    'Privacy Policy must list hours worked and pay among staff records',
);
assert.match(
    privacyPage,
    /positions, shifts, hours worked, and the front-desk actions they take/,
    'Privacy Policy must say teen staff accounts hold hours worked',
);
assert.match(
    privacyPage,
    /Time and pay records: kept while the Organization(’|&#8217;|&rsquo;|')s account is open/,
    'Privacy Policy must state how long time and pay records are kept',
);

const helpPage = pages.find(({ pagePath }) => pagePath === 'help/index.html')?.html ?? '';
assert.match(helpPage, /Starter includes every module for 2% of every transaction/);
assert.match(helpPage, /Can we build and host our club website in Memberley\?/);
assert.match(helpPage, /Trial clubs cannot connect a domain/);
assert.match(
    helpPage,
    /Live means the move request exists, an owner has approved the switch, and the custom domain is serving traffic/,
);
if (homepage.includes('data-flat="500"')) {
    assert.match(helpPage, /At \$25,000, both plans cost \$500/);
}

assert.match(
    helpPage,
    /browse our <a\b[^>]*>documentation<\/a>, or <a\b[^>]*>email Tommy<\/a>/,
    'Help intro must keep a space before the documentation and email links',
);
assert.match(helpPage, /Email Tommy/, 'Help CTA must name the person who answers');
assert.match(
    helpPage,
    /Open the live demo/,
    'Help FAQ about the demo must link straight to it',
);

assert.match(
    helpPage,
    /Read the Security page/,
    'Help FAQ about protecting member data must link to the Security page',
);

const securityPage = pages.find(({ pagePath }) => pagePath === 'security/index.html')?.html ?? '';

// The Security page summarizes a contractual promise, so the number may only
// change in both places at once.
for (const [name, html] of [['Security page', securityPage], ['Terms', termsPage]]) {
    assert.deepEqual(
        [...new Set(html.match(/\b99\.\d+%/g) ?? [])],
        ['99.95%'],
        `${name} must state the 99.95% uptime commitment and no other figure`,
    );
}
assert.match(
    securityPage,
    /href="\/terms#s-04"/,
    'Security page must link the uptime promise to its binding terms',
);
assert.match(termsPage, /id="s-04"/, 'Terms must keep the anchor the uptime promise links to');

const courtReservePage =
    pages.find(({ pagePath }) => pagePath === 'alternatives/courtreserve/index.html')?.html ?? '';

assert.doesNotMatch(
    courtReservePage,
    /pool-first/i,
    'CourtReserve comparison must not position Memberley as pool-first',
);
assert.match(
    courtReservePage,
    /Registration, payment, and every court block/,
    'CourtReserve comparison must showcase the complete class and event workflow',
);
assert.match(
    courtReservePage,
    /Members \+ guests/,
    'CourtReserve comparison must mention public and member registration',
);
assert.match(
    courtReservePage,
    /Automatic waitlist/,
    'CourtReserve comparison must mention automatic waitlists',
);
assert.match(
    courtReservePage,
    /Runs beyond the season/,
    'CourtReserve comparison must mention off-season programming',
);
assert.match(
    courtReservePage,
    /Point of sale &amp; inventory/,
    'CourtReserve comparison must show how clubs can expand into additional modules',
);

console.log(`Marketing smoke checks passed for ${pages.length} pages.`);
