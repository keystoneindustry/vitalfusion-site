// ─────────────────────────────────────────────────────────────────────────────
// ALL WEBSITE TEXT LIVES HERE. Change the words between the quotes and the site
// updates. Every button on the homepage leads to the coaching application.
// ─────────────────────────────────────────────────────────────────────────────

export const site = {
  brand: "Vital Fusion Coaching",
  logo: "/images/vf-logo.png",
  coachName: "Tyler Kendrick",
  // Required in marketing email footers (CAN-SPAM).
  mailingAddress: "1802 Charolais Court, Bel Air, MD 21015",
  instagram: "", // e.g. "vitalfusioncoaching" (no @). Leave "" to hide the link.
  applyCta: "Apply for 1:1 Coaching",

  hero: {
    eyebrow: "For busy professionals tired of belly fat, crash diets and Monday restarts",
    // Two lines: the first part, then the blue part followed by the last part.
    headline: ["Work full time?", "Still get lean.", ""],
    // Blurb under the headline, above the application. **Double stars** = bold.
    sub: "1:1 coaching that helps busy professionals lose fat, build muscle and **regain the confidence you once had**, even if you've *tried everything* before.",
    // One short line under the headline, and one proof line under the application (real results only).
    line: "1:1 coaching · Ages 25 to 45",
    // Three short chips under the application.
    chips: ["Custom training", "Custom nutrition", "Weekly check-ins"],
    // A second line right under those three.
    chipsLine2: "24/7 messaging with me",
    // The intro: this button shows first, and tapping it opens the application in the same spot.
    startButton: "Apply now",
    startNote: "Takes about 60 seconds. I review every application myself.",
    proofLine: "Charlie G. lost 16 lbs in 8 weeks · Coach Tyler went from 215 to 190",
    // Button lower on the page that scrolls back up to the application.
    button: "Start My Transformation",
    note: "Takes 60 seconds",
    // Holiday line under the button. Set to "" after New Year's to hide it.
    holiday: "Start now and get a head start on the holidays, instead of starting over in January.",
    photo: "/images/coach-photo.webp",
  },

  // Homepage, right under the application: the pain points, then what coaching looks like in a work week (Dec 26, 2026).
  familiar: {
    title: "Sound *familiar?*",
    items: [
      "You sit all day, then get home too tired to train",
      "You start strong, then work gets busy and you fall off",
      "Your clothes fit tighter than they did a year ago",
      "You keep telling yourself you'll start Monday",
    ],
    closing: "You're not lazy. **You need a plan built around your job.**",
  },
  workWeek: {
    title: "Built around your *work week*",
    items: [
      { label: "Training", text: "Most people train 3 or 4 days a week, at home or at the gym." },
      { label: "Nutrition", text: "Foods you already like, with room for work lunches and weekends." },
      { label: "Check-ins", text: "Every week I look at your progress and adjust your plan." },
      { label: "Messages", text: "Text me any time, 24/7. When work gets crazy, we change the plan." },
    ],
  },

  // Homepage "my story" section: 3 photos (skinny → 215 → now) and a few lines about Tyler.
  // A photo set to "" shows a "photo coming soon" box instead.
  story: {
    headline: "I work full time *too.*",
    photos: [
      { src: "/images/transformation/skinny.webp", label: "Skinny" },
      { src: "/images/transformation/heavy.webp", label: "205 lb fluffy" },
      { src: "/images/transformation/now.webp", label: "Now · 190 lb" },
    ],
    paragraphs: [
      "I have a full-time sales job, so I know what it's like to sit all day and get home with nothing left.",
      "I started out as the skinny guy who couldn't put on size. Then I swung the other way and ended up at 205 pounds and fluffy.",
      "I got lean without quitting my job, crash dieting or living in the gym. Now I'm 190, and I help people with full-time jobs do the same.",
    ],
    coachRole: "Your coach",
    resultsTitle: "Client *results*",
    closing: "Your *turn.*",
    button: "Apply for 1:1 Coaching",
  },

  // Hidden page at /coachingprogram: the video page that was the homepage until Dec 7, 2026.
  // Email buttons that say "See how 1:1 coaching works" lead here. This is the text above the video.
  coachingProgram: {
    eyebrow: "For busy professionals tired of belly fat, crash diets and Monday restarts",
    // Two lines: the first part, then the blue part followed by the last part.
    headline: ["Get back in shape", "and keep it off", "for good."],
    // **Double stars** = bold.
    sub: "1:1 coaching that helps busy professionals lose fat, build muscle and **regain the confidence you once had**, even if you've *tried everything* before.",
    // Only the top button says this; every other button uses applyCta.
    button: "Start My Transformation",
    note: "Takes 60 seconds",
    // New Year's offer (Tyler, Dec 24, 2026): the next 5 people who start 1:1 coaching get his New Year's rate.
    // It's a real limit: lower `left` each time someone joins. At 0 it disappears from the page.
    // Call it a rate or a reward, never a discount, deal or % off, and never show an amount.
    newYear: {
      left: 5,
      strip: "New Year's rate for the next {n}",
      kicker: "For the New Year",
      title: "Most people will wait. *You don't have to.*",
      text: "My New Year's rate goes to the next **{n}** to start 1:1 coaching. It's my way of rewarding you for taking action now, instead of saying \"someday\" for another year.",
      foot: "Apply, and I'll go over it with you on our call.",
      closing: "The New Year's rate is for the next {n} to start.",
    },
  },

  // Homepage video, stored on this site at public/video/vsl.mp4 (720p, ~20 MB, 4:15; new edit Nov 28, 2026; v4 with new pictures Nov 30).
  // To swap it, replace that file (keep the same name) and the poster image.
  video: {
    src: "/video/vsl.mp4",
    poster: "/images/vsl-thumb.webp",
    unmuteLabel: "Tap to watch with sound",
  },

  // "Sound familiar?" checklist right under the video. *Stars* = italic accent font.
  pain: {
    eyebrow: "Sound familiar?",
    headline: "You used to feel *good in your own skin.*",
    items: [
      "You avoid photos, or delete them after",
      "Your clothes fit tighter than they did a few years ago",
      "You start a diet on Monday and you're done by Thursday",
      "Work, kids and travel eat every free hour you have",
      "You've lost the weight before, and it came right back",
      "You're tired by 2 p.m. and don't feel like yourself",
    ],
    closing: "None of this means you're lazy. It means every plan you've tried was built for someone with more time.",
  },

  // Words wrapped in *stars* show in the italic accent font.
  pillars: {
    eyebrow: "Why this time is different",
    headline: "You're not lazy. *You're busy.*",
    sub: "Most plans ask for hours in the gym and a diet you can't live with. Mine is built on 3 pillars.",
    items: [
      {
        icon: "plate",
        label: "Pillar 1",
        title: "No extreme dieting.",
        text: "No cutting carbs to zero, no skipping meals, no crash diets. You eat foods you already like and still lose fat.",
      },
      {
        icon: "calendar",
        label: "Pillar 2",
        title: "No living in the gym.",
        text: "Short workouts a few days a week, at home or the gym. Long workdays, kids and travel are planned for, and the plan changes when your week does.",
      },
      {
        icon: "infinity",
        label: "Pillar 3",
        title: "Confidence that lasts.",
        text: "You build habits that keep the weight off, so you feel good in your clothes and in photos, and this is the last time you start over.",
      },
    ],
    closing: "You don't need more discipline. You need a plan that fits the life you already have, and someone in your corner.",
  },

  how: {
    eyebrow: "How it works",
    headline: "From busy and stuck to *back in shape.*",
    steps: [
      { title: "Apply", text: "Fill out the 60-second application so I can see your goals." },
      { title: "Quick call", text: "We hop on a short call to make sure it's a good fit." },
      { title: "Your personalized plan", text: "Meals with foods you like and workouts that fit your calendar. Nothing extreme." },
      { title: "Weekly check-ins", text: "We check in every week and adjust, so one busy week never knocks you off track." },
    ],
  },

  whatYouGet: {
    eyebrow: "What you get",
    headline: "Everything you need. *Nothing you don't.*",
    items: [
      { icon: "dumbbell", title: "Workouts that fit your schedule", text: "Short sessions at home, the gym or on the road." },
      { icon: "plate", title: "No extreme dieting", text: "Foods you already like, plus a plan for eating out and weekends." },
      { icon: "chat", title: "Weekly 1:1 check-ins", text: "Plus messaging access whenever you have a question." },
    ],
    // Swipe-through app screens (images in public/images). Not shown since Dec 7, 2026 (Tyler no longer uses that app).
    appScreens: [
      { image: "/images/app-home.webp", title: "Your daily dashboard", text: "Today's to-dos, your why and your latest wins, all on one screen." },
      { image: "/images/app-grocery.webp", title: "Built-in grocery list", text: "Planned around your meal plan, so shopping is easier than ever." },
      { image: "/images/app-training.webp", title: "Your workouts", text: "A program built for your schedule, with notes on how to progress." },
      { image: "/images/app-meals.webp", title: "Meal library", text: "Recipes that fit your numbers. Swap any meal for another in the same group." },
      { image: "/images/app-ai.webp", title: "AI nutrition assistant", text: "Find the best options at fast food spots when you're eating on the go." },
      { image: "/images/app-habits.webp", title: "Habit tracking", text: "Steps, water and streaks that keep you consistent day to day." },
      { image: "/images/app-progress.webp", title: "Progress + check-ins", text: "Your weight graph, progress photos and weekly check-ins in one place." },
      { image: "/images/app-more.webp", title: "Everything in one app", text: "Check-ins, resources, food log and more, always one tap away." },
    ],
  },

  fit: {
    yesTitle: "This is *for you* if…",
    yes: [
      "You're a busy professional and your health keeps sliding down the list",
      "You've tried diets that worked for a few weeks, then didn't",
      "You want to feel confident in your clothes and in photos again",
      "You have 15+ lbs to lose and want it gone for good",
      "You want a real person checking in on you, not just an app",
    ],
    noTitle: "This is *not* for you if…",
    no: [
      "You want a crash diet or a quick fix before an event",
      "You only want a PDF meal plan to do on your own",
      "You aren't willing to track your food or train a few times a week",
      "You want a plan that has you in the gym 2 hours a day",
    ],
  },

  results: {
    eyebrow: "Client Results",
    headline: "Busy people. *Real results.*",
    featured: {
      name: "Charlie G.",
      headline: "Lost 16 lbs in 8 weeks",
      image: "/images/graph2.webp",
      quote: "So far everything's been great. I feel better and I am getting comments from my family about my weight loss",
      points: [
        "No extreme dieting",
        "Still enjoyed the foods he loves",
        "Flexible workouts that fit his schedule",
        "Family noticed the transformation",
      ],
    },
    // Other client check-ins (real quotes) with their weigh-in charts.
    // (Charlie's own quote and chart are in `featured` above.)
    cards: [
      {
        image: "/images/graph1.webp",
        headline: "Still eating chips. Still losing weight.",
        quote: "I didn't expect to still be able to eat chips and such and lose weight. But the macro plan and guides actually helped a lot with being able to include things like that.",
      },
      {
        image: "/images/graph3.webp",
        headline: "Never felt hungry",
        quote: "Never felt stuffed or that I wasn't eating enough. Perfect amount to feel full and recover the next day",
      },
    ],
  },

  method: {
    eyebrow: "How It Works",
    headline: "The V.I.T.A.L. Method",
    sub: "A simple system for fat loss that lasts.",
    steps: [
      { letter: "V", title: "Verify the Barriers", text: "Find what's really holding you back." },
      { letter: "I", title: "Install Simple Structure", text: "A plan that fits YOUR life." },
      { letter: "T", title: "Target Sustainable Fat Loss", text: "Steady progress, no crash diets." },
      { letter: "A", title: "Audit and Adapt", text: "Regular check-ins to adjust your plan." },
      { letter: "L", title: "Learn to Maintain Long-Term", text: "Habits that last beyond the program." },
    ],
  },

  about: {
    eyebrow: "Your Coach",
    headline: "Meet your coach",
    paragraphs: [
      "I've been where you are. After years of trying every diet and workout program, I found what actually works: a sustainable, personalized approach that fits your life.",
      "I still work a desk job in sales, with work lunches and happy hours. I stay in shape and built my dream body anyway, using the same system I'll build around your life.",
      "Now I help busy professionals get back in shape and feel confident again, without extreme dieting or living in the gym. Most of my clients come to me after years of starting over. They don't need more willpower. They need a plan that fits a full calendar, and someone checking in every week.",
    ],
    credentials: ["Nutrition Specialist", "5+ Years Experience"],
  },

  closing: {
    headline: "The time will pass *either way.*",
    sub: "Are you done letting your body hold you back? A year from now you could feel confident and like yourself again, or still be waiting for the right Monday to start.",
    disclaimer: "Results vary and depend on your starting point, effort and consistency.",
  },

  // Email the applicant gets right after applying.
  confirmationEmail: {
    subject: "We got your application 💪",
    heading: "We got your application!",
    body: "Thanks for applying for coaching with Vital Fusion. I'll personally review your answers and reach out soon to set up your free consultation call.",
    linkIntro: "While you wait, take a minute to read what happens next:",
    linkButton: "See what happens next →",
    signOff: "Talk soon,",
    // Video funnel version (they qualified and can book straight away): the button goes to the booking link.
    funnelBody: "Thanks for applying for coaching with Vital Fusion. You qualified for a free strategy session, so the next step is to pick a time for your call.",
    funnelLinkIntro: "If you haven't booked yet, grab a time here:",
    funnelLinkButton: "Book my strategy session →",
  },

  // Hidden page linked from the email above (vitalfusioncoaching.com/next-steps).
  // It isn't in the menu and search engines are told not to list it.
  // Hidden page at /welcome: where the checkout sends a new client right after they pay.
  // Paste https://vitalfusioncoaching.com/welcome into the checkout's "after payment" / redirect setting.
  // Kept to just this on purpose: Tyler is on the call with them when they pay, so he says the rest himself.
  welcome: {
    eyebrow: "Payment confirmed",
    headline: "You're in. *Welcome* to the team.",
    intro: "This is the part most people never get to. You stopped thinking about it and committed. I'm excited to work with you.",
  },

  // The video funnel's booking part (/apply → /book → /call-booked, and the bare header on those pages).
  // true = live (published Dec 17, 2026). false would take it off the live site again (test links still show it).
  videoFunnelLive: true,

  // Hidden page at /book: right after the application is sent (unless they answered "No" to the invest
  // question), they land here and book their strategy call. The calendar is the Cal.com link below.
  bookCall: {
    // The part of the Cal.com link after cal.com/
    calLink: "tyler-kendrick-rb0c8a/strategy-session",
    // Two lines: the first is the blue slanted one, the second is white.
    headline: "Congrats, you qualify!",
    sub: "Book your free strategy session",
    cardTitle: "But before you book...",
    coversTitle: "Here's what the strategy call covers",
    covers: [
      "Your goals, schedule, and past fitness experience",
      "Whether online 1:1 coaching is actually the right fit",
      "A system you can use to improve your health and wellbeing starting today",
    ],
    note: "The call is free and lasts about 45 minutes on Google Meet. I'm excited to help you hit your goals.",
    button: "Choose a time",
    calendarTitle: "Pick a day and time",
  },

  // Hidden page at /call-booked: shown right after they book the call. Four steps, then client results.
  callBooked: {
    headline: "You're almost there...",
    // The first word(s) before the colon show in blue.
    sub: "Important: complete the steps below before your call",
    // Step 1. Put the video file in public/video/ and its path here (e.g. "/video/before-call.mp4").
    // While this is "", a black box that says "Video will go here" shows instead.
    video: { title: "Watch this video before continuing", src: "/video/before-call.mp4", poster: "/video/before-call.jpg", placeholder: "Video will go here" },
    // Under the video: a button that opens their Messages app with this text ready to send to this number.
    confirmText: {
      line: "Tap the button below. It sends me a text to confirm your call.",
      button: "Confirm your call",
      phone: "+14438004593",
      message: "Hi, I'm locking in my call.",
    },
    // Step 2. The picture is Tyler's own screenshot of the invite.
    calendar: {
      title: "Confirm your appointment in your calendar",
      text: "Open the calendar invite in your email and tap *Yes*. That confirms your spot and puts the call on your calendar.",
      image: "/images/funnel/calendar-yes.jpg",
      caption: "Tap “Yes” on the invite. Your Google Meet link is in the same email.",
    },
    // Step 3. Tap a question to open it.
    faq: {
      title: "Review these common questions before continuing",
      items: [
        { q: "I've tried programs before and fell off. Why would this be different?", a: "Most programs hand you a plan and leave. Here I check in with you every week and change the plan when life changes, so one bad week doesn't turn into quitting." },
        { q: "Do I have to give up the foods I like?", a: "No. There's no extreme dieting. Your nutrition is built around foods you already like, with a plan for eating out and weekends." },
        { q: "Will this fit around my job and schedule?", a: "Yes. Your training is built around your week, whether you train at home, at the gym or on the road. We'll go over your schedule on the call." },
        { q: "How much support do I actually get?", a: "Custom training, custom nutrition and a 1:1 check-in with me every week, plus you can message me whenever you have a question." },
        { q: "What happens on the strategy call?", a: "It's a free 45-minute call on Google Meet. We go over your goals, what's gotten in your way, and a plan going forward, then decide together if coaching is the right fit. No pressure." },
        { q: "How fast will I see results?", a: "It depends on where you're starting and how consistent you are. As one example, Charlie lost 16 lbs in his first 8 weeks. Individual results vary." },
      ],
    },
    // Step 4.
    prepare: {
      title: "Prepare for your strategy call",
      list: ["Confirm the booking email", "Take the call in a quiet place, on a laptop if you can", "Come with your questions and a clear idea of your goal"],
    },
    resultsTitle: "Real client results",
    disclaimer: "Results vary and depend on your starting point, effort and consistency.",
  },

  nextSteps: {
    eyebrow: "Application received",
    headline: "You took the first step.",
    intro:
      "Most people think about changing their body for months, sometimes years, and never actually do anything about it. You just did. Filling out that application meant being honest about where you are and where you want to be, and that's the exact mindset that gets results.",
    stepsTitle: "Here's what happens next",
    steps: [
      { title: "I review your application", text: "I read every application personally, so I know your goals before we ever talk." },
      { title: "We reach out to schedule your call", text: "Keep an eye on your phone and email (check spam too). We'll get your free consultation call on the calendar." },
      { title: "We talk about your goals and fit", text: "On the call we'll go over where you are, where you want to be, and whether 1:1 coaching is the right fit for you. No pressure, just an honest conversation." },
    ],
    closing:
      "Whatever happened with past diets or programs doesn't decide what happens next. You don't need to be perfect to start, you just need to keep showing up, and you already proved you can. I'm looking forward to talking with you.",
    signOff: "Talk soon,",
    // Paste a YouTube link here later to show your video on this page.
    videoUrl: "",
  },

  // Hidden nutrition plan calculator at /macros (Instagram "comment MACROS" link; the URL stays /macros).
  macroQuiz: {
    // *Stars* = italic accent font.
    title: "Free nutrition plan *calculator*",
    intro: "Answer a few quick questions and get your daily calories, protein, carbs and fat, plus a sample day of meals built around foods you love.",
    startButton: "Build My Nutrition Plan →",
    note: "Takes about 60 seconds · 100% free",
    // Intro screen (same look as the Blueprint sign-up page).
    pill: "Free tool · Takes about 60 seconds",
    stats: [
      { value: "60", label: "Seconds to finish" },
      { value: "4", label: "Daily targets" },
      { value: "3", label: "Go-to meals" },
      { value: "$0", label: "Cost" },
    ],
    gets: [
      { name: "Your daily targets", text: "Calories, protein, carbs and fat, worked out from your body, your goal and how active you are." },
      { name: "Your goal date", text: "A realistic date for hitting your goal weight, if you're losing fat or building muscle." },
      { name: "A sample day of meals", text: "A full day of eating that hits your numbers, built around foods you pick." },
      { name: "My top 3 meals for your goal", text: "The meals I'd start with, and why each one works." },
      { name: "Tips for what gets in your way", text: "Simple fixes for the things you tell me you struggle with most." },
    ],
    coachQuote: "This is the formula I used to go from 215 to 190 while working a full-time job.",
    leadTitle: "Where should I send your plan?",
    leadNote: "Your results show on the next screen, and I'll email you a copy.",
    resultsButton: "Show My Results →",
    // Titles and "why it works" change with the goal they pick.
    mealsTitle: {
      lose: "My top 3 fat-loss meals",
      muscle: "My top 3 muscle-building meals",
      recomp: "My top 3 recomp meals",
    },
    mealsSub: "These are the meals my clients eat most. They're not portioned to your macros, just great go-to options.",
    meals: [
      {
        name: "Sockeye salmon, sweet potatoes & vegetables",
        nameFor: { muscle: "Atlantic salmon, sweet potatoes & veggies" },
        why: {
          lose: [
            "Salmon is lean protein packed with omega-3 fats",
            "Sweet potatoes and vegetables add fiber, so you stay full longer",
            "Lots of food on the plate for the calories",
          ],
          muscle: [
            "Atlantic salmon is high-quality protein to build and repair muscle",
            "Its extra omega-3 fats add calories and support recovery",
            "Sweet potatoes refuel your muscles with slow-digesting carbs",
          ],
          recomp: [
            "Lean protein to hold on to muscle while you lose fat",
            "Sweet potatoes fuel your lifting without a lot of calories",
            "Fiber from the vegetables keeps you full in a small deficit",
          ],
        },
      },
      {
        name: "Nonfat Greek yogurt bowl",
        detail: "with protein powder, fruit, honey & almond butter",
        why: {
          lose: [
            "Greek yogurt + protein powder = a huge hit of protein",
            "Probiotics in the yogurt support healthy digestion",
            "Fruit adds fiber, and it tastes like dessert, which kills cravings",
          ],
          muscle: [
            "Greek yogurt + protein powder = 40g+ of protein in one bowl",
            "Slow-digesting yogurt protein makes it a great pre-bed snack",
            "Fruit, honey and almond butter add the extra calories you need to grow",
          ],
          recomp: [
            "40g+ of protein in one bowl makes your daily target easy",
            "Filling for the calories, so the small deficit feels easy",
            "Satisfies your sweet tooth without throwing off your day",
          ],
        },
      },
      {
        name: "93/7 ground beef, potatoes & pineapple",
        nameFor: { muscle: "93/7 ground beef, jasmine rice & pineapple" },
        why: {
          lose: [
            "Lean beef is high in protein, iron and B12",
            "Potatoes are one of the most filling foods per calorie",
            "Pineapple adds fiber, vitamin C and natural sweetness",
          ],
          muscle: [
            "Beef is packed with protein, iron, B12 and natural creatine",
            "Jasmine rice is an easy, fast-digesting carb to fuel hard training",
            "Pineapple adds quick carbs and vitamin C for recovery",
          ],
          recomp: [
            "Lean beef is high in protein, iron and B12",
            "Potatoes are filling and great fuel for your workouts",
            "Pineapple adds fiber, vitamin C and natural sweetness",
          ],
        },
      },
    ],
    bridgeTitle: "That's where I come in.",
    bridge: "A plan built around your life, weekly check-ins, and someone in your corner.",
    // Client example, shown on the results page only (not in the email).
    clientExample: {
      label: "Real client example",
      image: "/images/graph2.webp",
      headline: "Charlie G. lost 16 lbs in 8 weeks",
      text: "No extreme dieting, and he still ate the foods he loves.",
    },
    bridgeButton: "Apply for 1:1 Coaching →",
    resultsVary: "Individual results vary.",
    disclaimer: "These numbers are estimates based on the Mifflin-St Jeor formula and are not medical advice. Check with your doctor before changing your diet, especially if you have a medical condition, are pregnant, or are under 18.",
    emailSubject: "Your nutrition plan 💪",
  },

  // The /vital-method promo page (used for ads / bio links)
  promo: {
    headline: "The VITAL Method",
    sub: "A Proven System for Sustainable Fat Loss",
    banner: "🎉 Limited Time: 30% OFF 1:1 Coaching",
    bannerSub: "For the next 5 people that sign up",
    testimonial:
      "Foods been great 👍, I feel like I still have different options for foods I like. Gym has been fine, I will admit that sometimes I don't hit every machine in the workout because the machine is ALWAYS busy. But I have some home workouts that I try to fill the gaps. Overall, I'm feeling great. I'm even getting comments from my family about my weight loss.",
    ctaHeadline: "Ready to Start Your Transformation?",
    ctaSub: "Apply now and get 30% off",
    ctaNote: "Limited spots available • Personalized coaching",
    cta: "Apply Now - Get 30% Off",
    fine: "Offer expires soon • Limited availability",
  },
};
