// ─────────────────────────────────────────────────────────────────────────────
// ALL TEXT FOR THE 90-DAY CHALLENGE PAGE (vitalfusioncoaching.com/challenge).
// Change the words between the quotes and the page updates. *Stars* = blue.
// ─────────────────────────────────────────────────────────────────────────────

export const challenge = {
  name: "The 90-Day Challenge",
  // Day 1, midnight Eastern. The countdown runs to this moment; after it the page switches to the "after" wording by itself.
  startsAt: "2027-01-04T05:00:00Z",
  startLabel: "Monday, January 4",
  endLabel: "Saturday, April 3",

  hero: {
    headline: ["Lose fat.", "Get lean.", "90 days."],
    // What it is and who it's for, before anything else.
    tag: "Online 1:1 coaching",
    who: "**For men and women** who work full time, want to lose fat, and keep falling off after a few weeks.",
    before: { kicker: "Starts Monday, January 4", spots: "Only 20 spots, because I coach every person 1:1 myself." },
    after: { kicker: "Now running", spots: "It kicked off January 4, but you can still join. Your 90 days start when you do." },
  },

  form: {
    title: "*Claim* your spot",
    sub: "No payment today · Takes 30 seconds",
    ageHint: "You need to be 18 or older.",
    contactTitle: "Where can I reach you?",
    contactHint: "I'll text you myself about the challenge.",
    button: "Sign me up",
    consent: "By signing up, you're okay with me texting, calling or emailing you about the challenge. Message rates may apply. Reply STOP anytime.",
  },

  what: {
    title: "What this *is*",
    lead: "I build your workouts and your nutrition, check on you every day and adjust your plan every week. You do it from your phone, at the gym or at home.",
    yes: {
      title: "What it is",
      items: ["Paid 1:1 coaching with me, Tyler", "All online, so you can live anywhere in the US", "Workouts and nutrition made just for you", "Someone checking on you every single day"],
    },
    no: {
      title: "What it isn't",
      items: ["A contest. You're not competing with anyone.", "A group class", "A crash diet, a detox or a meal delivery", "A PDF or an app you're left alone with"],
    },
  },

  who: {
    title: "Who it's *for*",
    yes: {
      title: "This is for you if",
      items: [
        "You want to lose fat and get lean",
        "You start strong, then fall off after a few weeks",
        "You work full time and need a plan that fits around it",
        "You're tired of guessing what to eat and how to train",
        "You're a beginner, or you're getting back into it",
      ],
    },
    no: {
      title: "It's not for you if",
      items: ["You want a quick fix", "You just want a plan to follow on your own", "You don't want to log your food or check in every week"],
    },
    note: "You need to be 18 or older.",
  },

  includes: {
    title: "What you *get*",
    items: [
      { icon: "dumbbell", title: "A training program built for you", text: "Made around your goal, your schedule and where you train, gym or home." },
      { icon: "plate", title: "A nutrition plan, updated every week", text: "Built around food you like. I adjust it each week based on how your body is responding." },
      { icon: "calendar", title: "Weekly check-ins", text: "You tell me how the week went. I look at everything and tell you exactly what to do next." },
      { icon: "phone", title: "1:1 calls every two weeks", text: "You and me, going over your progress and anything that's getting in the way." },
      { icon: "chat", title: "24/7 texting with me", text: "At a restaurant, stuck on an exercise, having a rough day? Text me. You get me, not a bot." },
      { icon: "check", title: "Daily accountability", text: "A short daily checklist in your app. I check it every day, so you never quietly fall off." },
    ],
  },

  calendar: {
    title: "Your *90 days*",
    first: "Monday, January 4",
    last: "Saturday, April 3",
    // What happens how often, in between.
    rows: [
      { when: "Every day", title: "Your checklist", text: "Follow your meals, do your workout or take a walk, and tick it off in the app. I look at it every day." },
      { when: "Every week", title: "Check-in + updated plan", text: "You send me your week. I adjust your nutrition for the next one." },
      { when: "Every 2 weeks", title: "1:1 call with me", text: "We go over your progress and fix what's not working." },
    ],
  },

  steps: {
    title: "How to *join*",
    items: [
      { title: "Sign up", text: "A few quick questions and your number. No payment today, no commitment." },
      { title: "I reach out personally", text: "I'll text you or message you on Instagram, learn where you're at and walk you through the details." },
      { title: "You start day 1 with a plan", text: "If it's a good fit, I build your training and nutrition before your first day." },
    ],
  },

  story: {
    title: "I've *done this* myself",
    paragraphs: [
      "I went from 205 pounds and fluffy to a lean 190, without crash diets and while working a full-time job.",
      "Most people don't need more willpower. They need a plan that fits their life and someone who notices when they slip. For 90 days, that's me.",
    ],
  },

  faq: {
    title: "Quick *questions*",
    items: [
      { q: "Is it free?", a: "No. This is paid 1:1 coaching, so it's an investment. When I reach out, I'll go over the price with you personally, so you'll know exactly what it is before you decide. Signing up here doesn't cost anything or commit you to anything.", after: "No. This is paid 1:1 coaching, so it's an investment. I'll go over the price with you personally when we talk, so you'll know exactly what it is before you decide. You haven't paid or committed to anything yet." },
      { q: "Is it online or in person?", a: "It's all online. Your workouts, meals and checklist are in an app on your phone, our calls are on video, and you can text me any time." },
      { q: "How much time does it take?", a: "You tell me how many days you can really train, and I build around that. Most people do 3 or 4 workouts a week. Your weekly check-in takes about 5 minutes." },
      { q: "What do I need?", a: "Your phone, a food scale and a bathroom scale. You don't need a gym. I can build your workouts for home." },
      { q: "I'm a beginner. Is that okay?", a: "Yes. Your plan starts from where you are now, not where someone else is." },
      { q: "Do I have to give up the foods I like?", a: "No. I work foods you like into your plan. That's a big part of why people stick to it." },
      { q: "What if I can't start on January 4?", a: "Sign up anyway and tell me. You can start later, and your 90 days begin on your day 1.", after: "Just tell me when you text me. You can start later, and your 90 days begin on your day 1." },
    ],
  },

  closing: { title: "Where will you be on *April 3?*", after: "Where will you be in *90 days?*", button: "Claim my spot" },

  // Money-back guarantee (Tyler, Dec 24, 2026), on /challenge and /challenge/confirmed. The conditions must stay visible next to it
  // and match the Terms (content/legal.ts, section 7) and the challenge agreement (coaching-app/lib/agreement.ts). Change all three together.
  guarantee: {
    hero: "**Money-back guarantee.** Follow the plan for 90 days. No results? You get it all back.",
    heroLink: "How it works",
    kicker: "The 90-day guarantee",
    title: "Get results or get your *money back*",
    lead: "Do everything I ask for 90 days. If you follow the plan and still don't see results, **I'll give you all of your money back.**",
    termsTitle: "Your side of the deal",
    terms: [
      "Follow your training and nutrition, and complete at least 90% of your daily checklist",
      "Send every weekly check-in, with your weight and photos",
      "Show up for our 1:1 calls (we can reschedule if something comes up)",
      "Email me within 14 days after day 90 if you want your money back",
    ],
    definition: "**\"No results\" means** your average weight, your photos and your strength are all no better than on day 1.",
  },

  // The confirmation page (/challenge/confirmed), right after they send the form.
  // To swap the video, replace public/video/challenge-next.mp4 and the .jpg next to it (keep the names).
  done: {
    title: "You're on the list",
    watch: "Watch this short video for your next steps.",
    video: { src: "/video/challenge-next.mp4", poster: "/video/challenge-next.jpg" },
    fast: "Next step: text me that you signed up.",
    button: "Text Tyler",
    message: "Hey Tyler, it's {name}. I just signed up for the 90-Day Challenge.",
    note: "Or keep an eye out for a text from me. I also sent you an email with the details.",
  },

  // Hidden page at /challenge/welcome: where Commas sends people right after they pay for the challenge.
  // Paste https://vitalfusioncoaching.com/challenge/welcome into both challenge products' after-payment redirect.
  welcome: {
    kicker: "Payment confirmed",
    headline: "Congrats. *You're in.*",
    lead: "Most people keep saying they'll start someday. You picked a day.",
    text: "You don't have to be perfect for this. You just have to keep showing up, and I'll be with you for all 90 days.",
    grid: "90 days. One box at a time.",
    next: { title: "Do this now", text: "Check your email for a message from Commas and open your 90\u00a0Day Challenge course. Watch the Start Here section first." },
    signoff: "Let's get to work.",
  },
};
